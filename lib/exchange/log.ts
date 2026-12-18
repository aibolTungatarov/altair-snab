import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ExchangeDirection, ExchangeLogStatus, Json } from "@/lib/types";

/*
 * Журнал обмена (SPEC §7.4): запись и обновление строк exchange_log.
 * Секреты в журнал не попадают: Authorization и ключи маскируются перед записью.
 */

export type ExchangeLogEntry = {
  direction: ExchangeDirection;
  operation: "order.create" | "counterparty.create" | "order.status" | "catalog.import";
  status: ExchangeLogStatus;
  entity_type?: "order" | "company" | "catalog" | null;
  entity_id?: string | null;
  entity_label?: string | null;
  method?: string | null;
  url?: string | null;
  request_headers?: Record<string, string> | null;
  request_body?: Json | null;
  response_status?: number | null;
  response_body?: Json | null;
  duration_ms?: number | null;
  error_message?: string | null;
  attempt?: number;
  parent_id?: string | null;
  correlation_id?: string | null;
};

export type ExchangeLogPatch = Partial<
  Pick<
    ExchangeLogEntry,
    | "status"
    | "entity_id"
    | "entity_label"
    | "response_status"
    | "response_body"
    | "duration_ms"
    | "error_message"
    | "request_body"
  >
>;

const SECRET_HEADERS = new Set([
  "x-exchange-secret",
  "cookie",
  "set-cookie",
  "apikey",
  "x-api-key",
  "proxy-authorization",
]);
const SECRET_BODY_KEY = /(password|passwd|secret|token|authorization|пароль|секрет)/i;
const MASK = "***";

/** Маскирует секреты в заголовках: «Authorization: Basic ***», «X-Exchange-Secret: ***». */
export function maskHeaders(headers: Record<string, string> | null | undefined): Record<string, string> | null {
  if (!headers) return null;
  const masked: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.toLowerCase();
    if (lower === "authorization") {
      const scheme = value.trim().split(/\s+/)[0];
      masked[name] = scheme && scheme !== value.trim() ? `${scheme} ${MASK}` : MASK;
    } else if (SECRET_HEADERS.has(lower)) {
      masked[name] = MASK;
    } else {
      masked[name] = value;
    }
  }
  return masked;
}

/** Маскирует значения полей, похожих на секреты, в теле запроса или ответа. */
export function maskSecrets(value: Json | null | undefined, depth = 0): Json | null {
  if (value === null || value === undefined) return null;
  if (depth > 8 || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => maskSecrets(item, depth + 1));
  const masked: { [key: string]: Json | undefined } = {};
  for (const [key, item] of Object.entries(value)) {
    masked[key] = SECRET_BODY_KEY.test(key) && item !== null && item !== undefined ? MASK : maskSecrets(item, depth + 1);
  }
  return masked;
}

/** Добавляет запись в журнал обмена. Возвращает id записи или null, если записать не удалось. Не бросает. */
export async function writeLog(entry: ExchangeLogEntry): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const row: Record<string, unknown> = {
      direction: entry.direction,
      operation: entry.operation,
      status: entry.status,
      entity_type: entry.entity_type ?? null,
      entity_id: entry.entity_id ?? null,
      entity_label: entry.entity_label ?? null,
      method: entry.method ?? null,
      url: entry.url ?? null,
      request_headers: maskHeaders(entry.request_headers),
      request_body: maskSecrets(entry.request_body),
      response_status: entry.response_status ?? null,
      response_body: maskSecrets(entry.response_body),
      duration_ms: entry.duration_ms ?? null,
      error_message: entry.error_message ?? null,
      attempt: entry.attempt ?? 1,
      parent_id: entry.parent_id ?? null,
    };
    if (entry.correlation_id) row.correlation_id = entry.correlation_id;
    const { data, error } = await admin.from("exchange_log").insert(row).select("id").single<{ id: string }>();
    if (error) {
      console.error("Журнал обмена: не удалось записать строку —", error.message);
      return null;
    }
    return data.id;
  } catch (error) {
    console.error("Журнал обмена: не удалось записать строку —", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Дополняет запись журнала результатом запроса. Не бросает. */
export async function updateLog(id: string | null, patch: ExchangeLogPatch): Promise<void> {
  if (!id) return;
  try {
    const admin = createAdminClient();
    const row: Record<string, unknown> = { ...patch };
    if ("response_body" in patch) row.response_body = maskSecrets(patch.response_body);
    if ("request_body" in patch) row.request_body = maskSecrets(patch.request_body);
    const { error } = await admin.from("exchange_log").update(row).eq("id", id);
    if (error) console.error("Журнал обмена: не удалось обновить строку —", error.message);
  } catch (error) {
    console.error("Журнал обмена: не удалось обновить строку —", error instanceof Error ? error.message : error);
  }
}
