import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../lib/constants";
import { requireEnv } from "./_db";

/*
 * Проверка RLS (SPEC §5): партнёр видит только своё; exchange_log, leads, onec_* недоступны;
 * аноним читает только categories и products.
 */

let failed = 0;
function check(name: string, pass: boolean, details = "") {
  if (!pass) failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${details ? ` — ${details}` : ""}`);
}

async function count(client: SupabaseClient, table: string): Promise<{ rows: number; denied: boolean }> {
  const { data, error } = await client.from(table).select("*").limit(1000);
  if (error) return { rows: 0, denied: true };
  return { rows: data?.length ?? 0, denied: false };
}

async function expectHidden(client: SupabaseClient, who: string, tables: string[]) {
  for (const table of tables) {
    const { rows, denied } = await count(client, table);
    check(`${who}: ${table} недоступна`, rows === 0, denied ? "доступ запрещён" : "0 строк");
  }
}

function newClient(): SupabaseClient {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

const CLOSED = ["exchange_log", "leads", "onec_settings", "onec_counterparties", "onec_products", "onec_orders", "_migrations"];
const PRIVATE = ["profiles", "companies", "cart_items", "orders", "order_items", "order_status_history"];

async function main() {
  const admin = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: allCompanies } = await admin.from("companies").select("id");
  const { data: allProfiles } = await admin.from("profiles").select("id");
  check("секретный ключ видит все компании и профили", (allCompanies?.length ?? 0) >= 3 && (allProfiles?.length ?? 0) >= 5);

  /* --- Аноним --- */
  const anon = newClient();
  const categories = await count(anon, "categories");
  const products = await count(anon, "products");
  check("аноним: читает categories", categories.rows === 6, `${categories.rows} строк`);
  check("аноним: читает products", products.rows === 48, `${products.rows} строк`);
  await expectHidden(anon, "аноним", [...PRIVATE, ...CLOSED]);
  const anonInsert = await anon.from("leads").insert({ name: "rls-check" });
  check("аноним: не может писать в leads", Boolean(anonInsert.error));
  const anonRpc = await anon.rpc("create_order_from_cart", {
    p_user: allProfiles?.[0]?.id,
    p_comment: null,
    p_delivery_address: null,
    p_desired_date: null,
  });
  check("аноним: не может вызвать create_order_from_cart", Boolean(anonRpc.error));

  /* --- Партнёр --- */
  const partner = newClient();
  const signIn = await partner.auth.signInWithPassword({ email: DEMO_ACCOUNTS.partner.email, password: DEMO_PASSWORD });
  check("partner@: вход", !signIn.error && Boolean(signIn.data.user), signIn.error?.message ?? "");
  const userId = signIn.data.user?.id ?? "";

  const { data: profiles } = await partner.from("profiles").select("id, company_id");
  check("partner@: видит только свой профиль", profiles?.length === 1 && profiles[0].id === userId, `${profiles?.length ?? 0} строк`);
  const companyId = profiles?.[0]?.company_id as string | undefined;

  const { data: companies } = await partner.from("companies").select("id");
  check("partner@: видит только свою компанию", companies?.length === 1 && companies[0].id === companyId, `${companies?.length ?? 0} строк`);

  const { data: orders } = await partner.from("orders").select("id, company_id");
  check(
    "partner@: видит только заказы своей компании",
    (orders?.length ?? 0) === 7 && (orders ?? []).every((o) => o.company_id === companyId),
    `${orders?.length ?? 0} строк`,
  );
  const orderIds = new Set((orders ?? []).map((o) => o.id));
  const { data: items } = await partner.from("order_items").select("order_id");
  check("partner@: позиции только своих заказов", (items?.length ?? 0) > 0 && (items ?? []).every((i) => orderIds.has(i.order_id)), `${items?.length ?? 0} строк`);
  const { data: history } = await partner.from("order_status_history").select("order_id");
  check("partner@: история только своих заказов", (history?.length ?? 0) > 0 && (history ?? []).every((h) => orderIds.has(h.order_id)), `${history?.length ?? 0} строк`);

  await expectHidden(partner, "partner@", CLOSED);

  const orderUpdate = await partner.from("orders").update({ status: "completed" }).eq("id", [...orderIds][0] ?? "").select("id");
  check("partner@: не может менять заказы", Boolean(orderUpdate.error) || (orderUpdate.data?.length ?? 0) === 0);
  const companyUpdate = await partner.from("companies").update({ discount_percent: 50 }).eq("id", companyId ?? "").select("id");
  check("partner@: не может менять скидку компании", Boolean(companyUpdate.error) || (companyUpdate.data?.length ?? 0) === 0);
  const partnerRpc = await partner.rpc("create_order_from_cart", { p_user: userId, p_comment: null, p_delivery_address: null, p_desired_date: null });
  check("partner@: не может вызвать create_order_from_cart напрямую", Boolean(partnerRpc.error));

  // Корзина: своя строка — можно, чужая — нельзя.
  const { data: someProduct } = await partner.from("products").select("id").limit(1).single();
  const productId = someProduct?.id as string;
  const ownCart = await partner.from("cart_items").upsert({ user_id: userId, product_id: productId, qty: 1 }).select();
  check("partner@: пишет в свою корзину", !ownCart.error && ownCart.data?.length === 1, ownCart.error?.message ?? "");
  const otherUser = (allProfiles ?? []).find((p) => p.id !== userId)?.id;
  const foreignCart = await partner.from("cart_items").insert({ user_id: otherUser, product_id: productId, qty: 1 });
  check("partner@: не может писать в чужую корзину", Boolean(foreignCart.error));
  const cleanup = await partner.from("cart_items").delete().eq("user_id", userId).eq("product_id", productId);
  check("partner@: удаляет свою строку корзины", !cleanup.error);

  /* --- Заявка на рассмотрении --- */
  const pending = newClient();
  const pendingSignIn = await pending.auth.signInWithPassword({ email: `pending@${DEMO_ACCOUNTS.partner.email.split("@")[1]}`, password: DEMO_PASSWORD });
  check("pending@: вход", !pendingSignIn.error);
  const { data: pendingOrders } = await pending.from("orders").select("id");
  check("pending@: не видит чужих заказов", (pendingOrders?.length ?? 0) === 0);
  const { data: pendingCompanies } = await pending.from("companies").select("id, status");
  check("pending@: видит только свою компанию", pendingCompanies?.length === 1 && pendingCompanies[0].status === "pending");

  console.log(failed === 0 ? "\nВсе проверки RLS пройдены." : `\nПровалено проверок: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("✗ Ошибка проверки RLS:", error instanceof Error ? error.message : error);
  process.exit(1);
});
