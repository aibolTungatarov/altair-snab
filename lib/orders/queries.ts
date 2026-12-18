import "server-only";

import { ORDER_STATUSES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem, OrderStatus, OrderStatusHistory } from "@/lib/types";
import { uuidSchema } from "@/lib/validators";

/* Чтение заказов кабинета — серверным клиентом под RLS: партнёр видит только заказы своей компании. */

export type OrderListRow = Pick<
  Order,
  | "id"
  | "number"
  | "created_at"
  | "status"
  | "exchange_status"
  | "total"
  | "items_count"
  | "onec_number"
  | "manager_name"
>;

const LIST_COLUMNS = "id, number, created_at, status, exchange_status, total, items_count, onec_number, manager_name";

export function parseOrderStatus(value: string | string[] | undefined): OrderStatus | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v && (ORDER_STATUSES as string[]).includes(v) ? (v as OrderStatus) : null;
}

export async function listOrders(
  companyId: string,
  options: { status?: OrderStatus | null; statuses?: OrderStatus[]; limit?: number } = {},
): Promise<OrderListRow[]> {
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(LIST_COLUMNS)
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  if (options.status) query = query.eq("status", options.status);
  if (options.statuses) query = query.in("status", options.statuses);
  if (options.limit) query = query.limit(options.limit);
  const { data, error } = await query.returns<OrderListRow[]>();
  if (error) throw new Error("Не удалось загрузить заказы");
  return data ?? [];
}

/** Количество заказов компании по статусам (для фильтра). */
export async function countOrdersByStatus(companyId: string): Promise<Record<OrderStatus | "all", number>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("status")
    .eq("company_id", companyId)
    .returns<Array<{ status: OrderStatus }>>();
  if (error) throw new Error("Не удалось загрузить заказы");
  const counts = Object.fromEntries([...ORDER_STATUSES, "all"].map((s) => [s, 0])) as Record<
    OrderStatus | "all",
    number
  >;
  for (const row of data ?? []) {
    counts[row.status] += 1;
    counts.all += 1;
  }
  return counts;
}

export type OrderDetails = {
  order: Order;
  items: OrderItem[];
  history: OrderStatusHistory[];
};

/** Заказ своей компании или null (чужой, несуществующий, некорректный id). */
export async function getOrderDetails(orderId: string, companyId: string): Promise<OrderDetails | null> {
  if (!uuidSchema.safeParse(orderId).success) return null;
  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("company_id", companyId)
    .maybeSingle<Order>();
  if (error) throw new Error("Не удалось загрузить заказ");
  if (!order) return null;

  const [{ data: items, error: itemsError }, { data: history, error: historyError }] = await Promise.all([
    supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("line_no", { ascending: true })
      .returns<OrderItem[]>(),
    supabase
      .from("order_status_history")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true })
      .returns<OrderStatusHistory[]>(),
  ]);
  if (itemsError || historyError) throw new Error("Не удалось загрузить заказ");

  return { order, items: items ?? [], history: history ?? [] };
}
