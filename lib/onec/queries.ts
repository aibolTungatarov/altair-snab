import "server-only";

import { onecDb } from "@/lib/onec/db";
import type { OnecCounterparty, OnecOrder, OnecProduct } from "@/lib/types";

/* Чтение «базы 1С» для экранов эмулятора. Вызывать только после requireRole("admin", "manager"). */

export type OnecOrderListRow = Omit<OnecOrder, "items" | "comment" | "delivery_address"> & {
  counterparty: Pick<OnecCounterparty, "ref_key" | "description" | "code"> | null;
};

export type OnecOrderDetails = OnecOrder & { counterparty: OnecCounterparty | null };

export type OnecCounterpartyRow = OnecCounterparty & { ordersCount: number; ordersTotal: number };

export async function listOnecOrders(): Promise<OnecOrderListRow[]> {
  const { data, error } = await onecDb()
    .from("onec_orders")
    .select(
      "ref_key, number, date, external_id, site_number, counterparty_key, status, manager, total, updated_at, counterparty:onec_counterparties(ref_key, description, code)",
    )
    .order("date", { ascending: false })
    .limit(500)
    .returns<OnecOrderListRow[]>();
  if (error) throw new Error(`Не удалось прочитать заказы клиентов: ${error.message}`);
  return data ?? [];
}

export async function getOnecOrder(ref: string): Promise<OnecOrderDetails | null> {
  const { data, error } = await onecDb()
    .from("onec_orders")
    .select("*, counterparty:onec_counterparties(*)")
    .eq("ref_key", ref)
    .maybeSingle<OnecOrderDetails>();
  if (error) throw new Error(`Не удалось прочитать документ: ${error.message}`);
  return data;
}

export async function listOnecCounterparties(): Promise<OnecCounterpartyRow[]> {
  const db = onecDb();
  const [counterparties, orders] = await Promise.all([
    db.from("onec_counterparties").select("*").order("code").returns<OnecCounterparty[]>(),
    db.from("onec_orders").select("counterparty_key, total, status").limit(5000).returns<
      Pick<OnecOrder, "counterparty_key" | "total" | "status">[]
    >(),
  ]);
  if (counterparties.error) throw new Error(`Не удалось прочитать контрагентов: ${counterparties.error.message}`);

  const stats = new Map<string, { count: number; total: number }>();
  for (const order of orders.data ?? []) {
    if (!order.counterparty_key) continue;
    const entry = stats.get(order.counterparty_key) ?? { count: 0, total: 0 };
    entry.count += 1;
    if (order.status !== "cancelled") entry.total += order.total;
    stats.set(order.counterparty_key, entry);
  }
  return (counterparties.data ?? []).map((row) => ({
    ...row,
    ordersCount: stats.get(row.ref_key)?.count ?? 0,
    ordersTotal: stats.get(row.ref_key)?.total ?? 0,
  }));
}

export async function listOnecProducts(): Promise<OnecProduct[]> {
  const { data, error } = await onecDb().from("onec_products").select("*").order("sku").limit(5000).returns<OnecProduct[]>();
  if (error) throw new Error(`Не удалось прочитать номенклатуру: ${error.message}`);
  return data ?? [];
}
