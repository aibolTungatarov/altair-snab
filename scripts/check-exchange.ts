import { createClient } from "@supabase/supabase-js";

import { retryExchange, sendOrderToOneC, syncCompanyToOneC } from "../lib/exchange";
import { requireEnv } from "./_db";

/*
 * Проверка контракта обмена (SPEC §7.4): функции не бросают исключений, возвращают ExchangeResult
 * и оставляют запись в exchange_log. Созданные проверкой записи удаляются.
 * Запуск: npm run check:exchange (нужен флаг --conditions=react-server из-за 'server-only').
 */

let failed = 0;
function check(name: string, pass: boolean, details = "") {
  if (!pass) failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${details ? ` — ${details}` : ""}`);
}

async function main() {
  const admin = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const created: string[] = [];

  const { data: order } = await admin.from("orders").select("id, number").order("number").limit(1).single();
  const { data: company } = await admin.from("companies").select("id, name").eq("status", "approved").limit(1).single();
  const { data: errorLog } = await admin.from("exchange_log").select("id").eq("status", "error").limit(1).single();
  if (!order || !company || !errorLog) throw new Error("Нет сид-данных: выполните npm run db:reset");

  const sent = await sendOrderToOneC(order.id);
  if (sent.logId) created.push(sent.logId);
  check("sendOrderToOneC возвращает результат без исключений", typeof sent.ok === "boolean", JSON.stringify(sent));
  const { data: sentLog } = await admin.from("exchange_log").select("operation, entity_id, entity_label").eq("id", sent.logId ?? "").maybeSingle();
  check("sendOrderToOneC пишет в exchange_log", sentLog?.operation === "order.create" && sentLog.entity_id === order.id, sentLog?.entity_label ?? "");

  const synced = await syncCompanyToOneC(company.id);
  if (synced.logId) created.push(synced.logId);
  check("syncCompanyToOneC возвращает результат без исключений", typeof synced.ok === "boolean", JSON.stringify(synced));

  const retried = await retryExchange(errorLog.id);
  if (retried.logId) created.push(retried.logId);
  check("retryExchange возвращает результат без исключений", typeof retried.ok === "boolean", JSON.stringify(retried));

  const missing = await sendOrderToOneC("00000000-0000-4000-8000-000000000000");
  if (missing.logId) created.push(missing.logId);
  check("sendOrderToOneC на несуществующем заказе не бросает", missing.ok === false);

  if (created.length > 0) await admin.from("exchange_log").delete().in("id", created);
  console.log(failed === 0 ? "\nКонтракт обмена соблюдён." : `\nПровалено проверок: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("✗ Ошибка проверки обмена:", error instanceof Error ? error.message : error);
  process.exit(1);
});
