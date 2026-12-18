import "server-only";

import { cache } from "react";

import {
  EXCHANGE_DIRECTION_LABELS,
  EXCHANGE_OPERATION_LABELS,
  type ExchangeOperation,
} from "@/lib/constants";
import { formatOneCDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  Category,
  Company,
  CompanyStatus,
  ExchangeDirection,
  ExchangeLog,
  ExchangeLogStatus,
  ExchangeState,
  Lead,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  Product,
  Profile,
} from "@/lib/types";

/*
 * Чтение данных админ-панели. Все функции вызываются только после requireRole('admin')
 * в странице или layout: admin-клиент обходит RLS.
 * Таблицы onec_* здесь не читаются (граница обмена, SPEC §7.1).
 */

export const PAGE_SIZE = { orders: 25, products: 50, exchange: 50 } as const;

/** Операции, которые можно повторить из журнала. */
export const RETRYABLE_OPERATIONS: readonly string[] = ["order.create", "counterparty.create"];

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? "неизвестная ошибка"}`);
}

/** Страница за пределами выборки: PostgREST отвечает PGRST103 (416). */
function isRangeError(error: { code?: string } | null): boolean {
  return error?.code === "PGRST103";
}

/** Общее число строк таблицы — для пагинации, когда запрошена страница за пределами выборки. */
async function countRows(table: "orders" | "products" | "exchange_log"): Promise<number> {
  const { count } = await createAdminClient().from(table).select("id", { count: "exact", head: true });
  return count ?? 0;
}

/* ===== Время в часовом поясе проекта ===== */

/** Начало текущих суток в TIMEZONE проекта и начало окна «7 дней» (включая сегодня), ISO. */
function dayBoundaries(now = new Date()): { todayStart: string; weekStart: string } {
  const local = formatOneCDate(now); // «2026-12-19T09:15:00» в TIMEZONE
  const offsetMs = Date.parse(`${local}Z`) - Math.floor(now.getTime() / 1000) * 1000;
  const todayStartMs = Date.parse(`${local.slice(0, 10)}T00:00:00Z`) - offsetMs;
  return {
    todayStart: new Date(todayStartMs).toISOString(),
    weekStart: new Date(todayStartMs - 6 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

/* ===== Ошибки обмена, требующие внимания ===== */

type LogKey = Pick<ExchangeLog, "id" | "operation" | "entity_id" | "parent_id" | "created_at" | "status">;

/**
 * Исходящие ошибки, после которых не было успешной операции того же типа для того же объекта
 * (ни повтором из журнала, ни повторной отправкой из карточки заказа).
 */
async function loadUnresolvedErrors(): Promise<LogKey[]> {
  const admin = createAdminClient();
  const { data: errors, error } = await admin
    .from("exchange_log")
    .select("id, operation, entity_id, parent_id, created_at, status")
    .eq("direction", "outbound")
    .eq("status", "error")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) fail("Не удалось загрузить ошибки обмена", error);
  const rows = (errors ?? []) as LogKey[];
  if (rows.length === 0) return [];

  const entityIds = [...new Set(rows.map((r) => r.entity_id).filter((v): v is string => Boolean(v)))];
  let successes: LogKey[] = [];
  if (entityIds.length > 0) {
    const { data, error: successError } = await admin
      .from("exchange_log")
      .select("id, operation, entity_id, parent_id, created_at, status")
      .eq("direction", "outbound")
      .eq("status", "success")
      .in("entity_id", entityIds);
    if (successError) fail("Не удалось загрузить журнал обмена", successError);
    successes = (data ?? []) as LogKey[];
  }

  return rows.filter((err) => {
    if (!err.entity_id) return true;
    const root = err.parent_id ?? err.id;
    return !successes.some(
      (ok) =>
        ok.operation === err.operation &&
        ok.entity_id === err.entity_id &&
        (ok.parent_id === root || ok.created_at > err.created_at),
    );
  });
}

/* ===== Счётчики меню ===== */

export type AdminCounters = { pendingCompanies: number; exchangeErrors: number; newLeads: number };

export const getAdminCounters = cache(async (): Promise<AdminCounters> => {
  const admin = createAdminClient();
  const [companies, leads, errors] = await Promise.all([
    admin.from("companies").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("leads").select("id", { count: "exact", head: true }).eq("is_processed", false),
    loadUnresolvedErrors(),
  ]);
  if (companies.error) fail("Не удалось посчитать заявки", companies.error);
  if (leads.error) fail("Не удалось посчитать обращения", leads.error);
  return {
    pendingCompanies: companies.count ?? 0,
    newLeads: leads.count ?? 0,
    exchangeErrors: errors.length,
  };
});

/* ===== Дашборд ===== */

export type DashboardEvent = {
  id: string;
  at: string;
  kind: "company" | "order" | "log";
  title: string;
  subtitle: string | null;
  href: string;
  badge:
    | { kind: "company"; status: CompanyStatus }
    | { kind: "order"; status: OrderStatus }
    | { kind: "log"; status: ExchangeLogStatus };
};

export type DashboardData = {
  counters: AdminCounters;
  ordersToday: number;
  ordersWeek: number;
  sumWeek: number;
  ordersExchangeErrors: number;
  events: DashboardEvent[];
};

export async function getDashboardData(): Promise<DashboardData> {
  const admin = createAdminClient();
  const { todayStart, weekStart } = dayBoundaries();

  const [counters, weekOrders, errorOrders, recentCompanies, recentOrders, recentLogs] = await Promise.all([
    getAdminCounters(),
    admin.from("orders").select("id, total, status, created_at").gte("created_at", weekStart),
    admin.from("orders").select("id", { count: "exact", head: true }).eq("exchange_status", "error"),
    admin
      .from("companies")
      .select("id, name, inn, status, created_at, reviewed_at")
      .order("created_at", { ascending: false })
      .limit(6),
    admin
      .from("orders")
      .select("id, number, total, status, created_at, company:companies(name)")
      .order("created_at", { ascending: false })
      .limit(8),
    admin
      .from("exchange_log")
      .select("id, created_at, direction, operation, entity_label, status, error_message")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (weekOrders.error) fail("Не удалось загрузить заказы", weekOrders.error);
  if (errorOrders.error) fail("Не удалось загрузить заказы", errorOrders.error);
  if (recentCompanies.error) fail("Не удалось загрузить заявки", recentCompanies.error);
  if (recentOrders.error) fail("Не удалось загрузить заказы", recentOrders.error);
  if (recentLogs.error) fail("Не удалось загрузить журнал обмена", recentLogs.error);

  const week = (weekOrders.data ?? []) as Array<Pick<Order, "id" | "total" | "status" | "created_at">>;
  const today = week.filter((o) => o.created_at >= todayStart);
  const sumWeek = week.filter((o) => o.status !== "cancelled").reduce((acc, o) => acc + Number(o.total), 0);

  const events: DashboardEvent[] = [];
  for (const c of (recentCompanies.data ?? []) as Array<
    Pick<Company, "id" | "name" | "inn" | "status" | "created_at" | "reviewed_at">
  >) {
    events.push({
      id: `company-${c.id}`,
      at: c.created_at,
      kind: "company",
      title: `Заявка на партнёрство: ${c.name}`,
      subtitle: `ИНН ${c.inn}`,
      href: `/admin/partners?company=${c.id}`,
      badge: { kind: "company", status: c.status },
    });
  }
  for (const o of (recentOrders.data ?? []) as unknown as Array<
    Pick<Order, "id" | "number" | "total" | "status" | "created_at"> & { company: { name: string } | null }
  >) {
    events.push({
      id: `order-${o.id}`,
      at: o.created_at,
      kind: "order",
      title: `Заказ ${o.number}`,
      subtitle: o.company?.name ?? null,
      href: `/admin/orders/${o.id}`,
      badge: { kind: "order", status: o.status },
    });
  }
  for (const l of (recentLogs.data ?? []) as Array<
    Pick<ExchangeLog, "id" | "created_at" | "direction" | "operation" | "entity_label" | "status" | "error_message">
  >) {
    events.push({
      id: `log-${l.id}`,
      at: l.created_at,
      kind: "log",
      title: `${EXCHANGE_OPERATION_LABELS[l.operation as ExchangeOperation] ?? l.operation} · ${EXCHANGE_DIRECTION_LABELS[l.direction]}`,
      subtitle:
        [l.entity_label, l.status === "error" ? l.error_message : null].filter(Boolean).join(" — ") || null,
      href: `/admin/exchange?log=${l.id}`,
      badge: { kind: "log", status: l.status },
    });
  }
  events.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  return {
    counters,
    ordersToday: today.length,
    ordersWeek: week.length,
    sumWeek,
    ordersExchangeErrors: errorOrders.count ?? 0,
    events: events.slice(0, 14),
  };
}

/* ===== Партнёры ===== */

export type ContactPerson = Pick<Profile, "id" | "full_name" | "phone" | "job_title"> & { email: string | null };

export type CompanyListRow = Company & { contact: Pick<Profile, "id" | "full_name"> | null };

export async function getCompanyStatusCounts(): Promise<Record<CompanyStatus | "all", number>> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("companies").select("status");
  if (error) fail("Не удалось загрузить заявки", error);
  const counts: Record<CompanyStatus | "all", number> = { all: 0, pending: 0, approved: 0, rejected: 0, blocked: 0 };
  for (const row of (data ?? []) as Array<{ status: CompanyStatus }>) {
    counts.all += 1;
    counts[row.status] += 1;
  }
  return counts;
}

export async function listCompanies(filters: { status?: CompanyStatus; q?: string }): Promise<CompanyListRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("companies")
    .select("*, profiles(id, full_name, role)")
    .order("created_at", { ascending: false })
    .limit(500);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.q) query = query.or(`name.ilike.*${filters.q}*,inn.ilike.*${filters.q}*`);
  const { data, error } = await query;
  if (error) fail("Не удалось загрузить партнёров", error);
  return ((data ?? []) as Array<Company & { profiles: Array<Pick<Profile, "id" | "full_name" | "role">> | null }>).map(
    ({ profiles, ...company }) => {
      const contact = profiles?.find((p) => p.role === "partner") ?? profiles?.[0] ?? null;
      return { ...company, contact: contact ? { id: contact.id, full_name: contact.full_name } : null };
    },
  );
}

export type CompanyDetails = {
  company: Company;
  contact: ContactPerson | null;
  reviewer: string | null;
  logs: Array<Pick<ExchangeLog, "id" | "created_at" | "operation" | "status" | "attempt" | "error_message">>;
  ordersCount: number;
};

export async function getCompanyDetails(companyId: string): Promise<CompanyDetails | null> {
  const admin = createAdminClient();
  const { data: company, error } = await admin.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (error) fail("Не удалось загрузить заявку", error);
  if (!company) return null;
  const typed = company as Company;

  const [profiles, reviewer, logs, orders] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, job_title, role")
      .eq("company_id", companyId)
      .order("created_at", { ascending: true }),
    typed.reviewed_by
      ? admin.from("profiles").select("full_name").eq("id", typed.reviewed_by).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    admin
      .from("exchange_log")
      .select("id, created_at, operation, status, attempt, error_message")
      .eq("entity_type", "company")
      .eq("entity_id", companyId)
      .order("created_at", { ascending: false })
      .limit(5),
    admin.from("orders").select("id", { count: "exact", head: true }).eq("company_id", companyId),
  ]);

  const profileRows = (profiles.data ?? []) as Array<Pick<Profile, "id" | "full_name" | "phone" | "job_title" | "role">>;
  const contactProfile = profileRows.find((p) => p.role === "partner") ?? profileRows[0] ?? null;
  let contact: ContactPerson | null = null;
  if (contactProfile) {
    const { data: authUser } = await admin.auth.admin.getUserById(contactProfile.id);
    contact = {
      id: contactProfile.id,
      full_name: contactProfile.full_name,
      phone: contactProfile.phone,
      job_title: contactProfile.job_title,
      email: authUser?.user?.email ?? null,
    };
  }

  return {
    company: typed,
    contact,
    reviewer: (reviewer.data as { full_name: string } | null)?.full_name ?? null,
    logs: (logs.data ?? []) as CompanyDetails["logs"],
    ordersCount: orders.count ?? 0,
  };
}

/* ===== Заказы ===== */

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
  | "exchange_error"
> & { company: Pick<Company, "id" | "name"> | null };

export async function listOrders(filters: {
  status?: OrderStatus;
  exchange?: ExchangeState;
  q?: string;
  page: number;
}): Promise<{ rows: OrderListRow[]; total: number }> {
  const admin = createAdminClient();
  const from = (filters.page - 1) * PAGE_SIZE.orders;
  let query = admin
    .from("orders")
    .select(
      "id, number, created_at, status, exchange_status, total, items_count, onec_number, exchange_error, company:companies(id, name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE.orders - 1);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.exchange) query = query.eq("exchange_status", filters.exchange);
  if (filters.q) query = query.or(`number.ilike.*${filters.q}*,onec_number.ilike.*${filters.q}*`);
  const { data, error, count } = await query;
  if (isRangeError(error)) return { rows: [], total: await countRows("orders") };
  if (error) fail("Не удалось загрузить заказы", error);
  return { rows: (data ?? []) as unknown as OrderListRow[], total: count ?? 0 };
}

export type OrderDetails = {
  order: Order;
  company: Company | null;
  author: Pick<Profile, "full_name" | "phone" | "job_title"> | null;
  items: OrderItem[];
  history: OrderStatusHistory[];
  logs: ExchangeLog[];
};

export async function getOrderDetails(orderId: string): Promise<OrderDetails | null> {
  const admin = createAdminClient();
  const { data: order, error } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error) fail("Не удалось загрузить заказ", error);
  if (!order) return null;
  const typed = order as Order;

  const [company, author, items, history, logs] = await Promise.all([
    admin.from("companies").select("*").eq("id", typed.company_id).maybeSingle(),
    admin.from("profiles").select("full_name, phone, job_title").eq("id", typed.user_id).maybeSingle(),
    admin.from("order_items").select("*").eq("order_id", orderId).order("line_no", { ascending: true }),
    admin
      .from("order_status_history")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
    admin
      .from("exchange_log")
      .select("*")
      .eq("entity_type", "order")
      .eq("entity_id", orderId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (items.error) fail("Не удалось загрузить позиции заказа", items.error);
  if (history.error) fail("Не удалось загрузить историю заказа", history.error);
  if (logs.error) fail("Не удалось загрузить журнал обмена", logs.error);

  return {
    order: typed,
    company: (company.data as Company | null) ?? null,
    author: (author.data as OrderDetails["author"]) ?? null,
    items: (items.data ?? []) as OrderItem[],
    history: (history.data ?? []) as OrderStatusHistory[],
    logs: (logs.data ?? []) as ExchangeLog[],
  };
}

/* ===== Товары ===== */

export type ProductListRow = Pick<
  Product,
  "id" | "sku" | "slug" | "name" | "brand" | "unit" | "pack_size" | "base_price" | "stock" | "is_active" | "updated_at"
> & { category: Pick<Category, "id" | "slug" | "name" | "icon"> | null };

export async function listCategories(): Promise<Array<Pick<Category, "id" | "slug" | "name">>> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("categories").select("id, slug, name").order("sort", { ascending: true });
  if (error) fail("Не удалось загрузить категории", error);
  return (data ?? []) as Array<Pick<Category, "id" | "slug" | "name">>;
}

export async function listProducts(filters: {
  categoryId?: string;
  q?: string;
  page: number;
}): Promise<{ rows: ProductListRow[]; total: number }> {
  const admin = createAdminClient();
  const from = (filters.page - 1) * PAGE_SIZE.products;
  let query = admin
    .from("products")
    .select(
      "id, sku, slug, name, brand, unit, pack_size, base_price, stock, is_active, updated_at, category:categories(id, slug, name, icon)",
      { count: "exact" },
    )
    .order("sku", { ascending: true })
    .range(from, from + PAGE_SIZE.products - 1);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.q) query = query.or(`name.ilike.*${filters.q}*,sku.ilike.*${filters.q}*,brand.ilike.*${filters.q}*`);
  const { data, error, count } = await query;
  if (isRangeError(error)) return { rows: [], total: await countRows("products") };
  if (error) fail("Не удалось загрузить товары", error);
  return { rows: (data ?? []) as unknown as ProductListRow[], total: count ?? 0 };
}

export type ProductsSummary = { lastUpdatedAt: string | null; lastImportAt: string | null; outOfStock: number };

export async function getProductsSummary(): Promise<ProductsSummary> {
  const admin = createAdminClient();
  const [updated, imported, outOfStock] = await Promise.all([
    admin.from("products").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin
      .from("exchange_log")
      .select("created_at")
      .eq("operation", "catalog.import")
      .eq("status", "success")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin.from("products").select("id", { count: "exact", head: true }).lte("stock", 0),
  ]);
  return {
    lastUpdatedAt: (updated.data as { updated_at: string } | null)?.updated_at ?? null,
    lastImportAt: (imported.data as { created_at: string } | null)?.created_at ?? null,
    outOfStock: outOfStock.count ?? 0,
  };
}

/* ===== Журнал обмена ===== */

export type ExchangeListRow = Pick<
  ExchangeLog,
  | "id"
  | "created_at"
  | "direction"
  | "operation"
  | "entity_type"
  | "entity_id"
  | "entity_label"
  | "method"
  | "response_status"
  | "duration_ms"
  | "status"
  | "error_message"
  | "attempt"
>;

export async function listExchangeLog(filters: {
  direction?: ExchangeDirection;
  operation?: ExchangeOperation;
  status?: ExchangeLogStatus;
  page: number;
}): Promise<{ rows: ExchangeListRow[]; total: number }> {
  const admin = createAdminClient();
  const from = (filters.page - 1) * PAGE_SIZE.exchange;
  let query = admin
    .from("exchange_log")
    .select(
      "id, created_at, direction, operation, entity_type, entity_id, entity_label, method, response_status, duration_ms, status, error_message, attempt",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE.exchange - 1);
  if (filters.direction) query = query.eq("direction", filters.direction);
  if (filters.operation) query = query.eq("operation", filters.operation);
  if (filters.status) query = query.eq("status", filters.status);
  const { data, error, count } = await query;
  if (isRangeError(error)) return { rows: [], total: await countRows("exchange_log") };
  if (error) fail("Не удалось загрузить журнал обмена", error);
  return { rows: (data ?? []) as ExchangeListRow[], total: count ?? 0 };
}

export type ExchangeChainRow = Pick<
  ExchangeLog,
  "id" | "created_at" | "status" | "attempt" | "response_status" | "error_message" | "parent_id"
>;

export async function getExchangeLogDetails(
  logId: string,
): Promise<{ log: ExchangeLog; chain: ExchangeChainRow[] } | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("exchange_log").select("*").eq("id", logId).maybeSingle();
  if (error) fail("Не удалось загрузить запись журнала", error);
  if (!data) return null;
  const log = data as ExchangeLog;
  const root = log.parent_id ?? log.id;

  const { data: chainData, error: chainError } = await admin
    .from("exchange_log")
    .select("id, created_at, status, attempt, response_status, error_message, parent_id")
    .or(`id.eq.${root},parent_id.eq.${root},correlation_id.eq.${log.correlation_id}`)
    .order("created_at", { ascending: true })
    .limit(50);
  if (chainError) fail("Не удалось загрузить цепочку повторов", chainError);
  const chain = (chainData ?? []) as ExchangeChainRow[];
  return { log, chain: chain.length > 1 ? chain : [] };
}

/* ===== Обращения ===== */

export async function listLeads(filter: "new" | "processed" | "all"): Promise<Lead[]> {
  const admin = createAdminClient();
  let query = admin.from("leads").select("*").order("created_at", { ascending: false }).limit(500);
  if (filter === "new") query = query.eq("is_processed", false);
  if (filter === "processed") query = query.eq("is_processed", true);
  const { data, error } = await query;
  if (error) fail("Не удалось загрузить обращения", error);
  return (data ?? []) as Lead[];
}

export async function getLeadCounts(): Promise<{ all: number; new: number; processed: number }> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("leads").select("is_processed");
  if (error) fail("Не удалось загрузить обращения", error);
  const rows = (data ?? []) as Array<{ is_processed: boolean }>;
  const processed = rows.filter((r) => r.is_processed).length;
  return { all: rows.length, processed, new: rows.length - processed };
}
