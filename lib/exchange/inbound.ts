import "server-only";

import { timingSafeEqual } from "node:crypto";

import { writeLog, type ExchangeLogEntry } from "@/lib/exchange/log";
import type { Json } from "@/lib/types";

/*
 * Общая обвязка входящих эндпоинтов 1С → сайт (SPEC §7.3):
 * проверка секрета X-Exchange-Secret, разбор JSON, запись каждого вызова в exchange_log.
 */

export type InboundOutcome = {
  status: number;
  body: Json;
  /** Текст ошибки для журнала; отсутствует — вызов успешен. */
  error?: string;
  entityId?: string | null;
  entityLabel?: string | null;
};

type InboundOptions = {
  operation: Extract<ExchangeLogEntry["operation"], "order.status" | "catalog.import">;
  entityType: "order" | "catalog";
};

const JSON_CONTENT_TYPE = "application/json; charset=utf-8";

export function inboundError(status: number, message: string, extra: Partial<InboundOutcome> = {}): InboundOutcome {
  return { status, body: { Результат: "error", Ошибка: message }, error: message, ...extra };
}

function secretMatches(received: string | null): boolean {
  const expected = process.env.EXCHANGE_WEBHOOK_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(received, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function parseJson(text: string): { ok: true; value: Json } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as Json };
  } catch {
    return { ok: false };
  }
}

export async function handleInbound(
  request: Request,
  options: InboundOptions,
  handler: (payload: Json) => Promise<InboundOutcome>,
): Promise<Response> {
  const startedAt = Date.now();
  const text = await request.text().catch(() => "");
  const parsed = parseJson(text);

  const loggedHeaders: Record<string, string> = {};
  for (const name of ["Content-Type", "Accept", "User-Agent"]) {
    const value = request.headers.get(name);
    if (value) loggedHeaders[name] = value;
  }
  const secret = request.headers.get("x-exchange-secret");
  if (secret !== null) loggedHeaders["X-Exchange-Secret"] = secret;

  let outcome: InboundOutcome;
  if (!secretMatches(secret)) {
    outcome = inboundError(401, "Неверный или отсутствующий секрет обмена (заголовок X-Exchange-Secret)");
  } else if (!parsed.ok) {
    outcome = inboundError(400, "Тело запроса должно быть корректным JSON");
  } else {
    try {
      outcome = await handler(parsed.value);
    } catch (error) {
      console.error("Входящий обмен:", error instanceof Error ? error.message : error);
      outcome = inboundError(500, "Внутренняя ошибка сайта при обработке запроса");
    }
  }

  await writeLog({
    direction: "inbound",
    operation: options.operation,
    status: outcome.error ? "error" : "success",
    entity_type: options.entityType,
    entity_id: outcome.entityId ?? null,
    entity_label: outcome.entityLabel ?? null,
    method: request.method,
    url: new URL(request.url).pathname,
    request_headers: loggedHeaders,
    request_body: parsed.ok ? parsed.value : text ? { raw: text.slice(0, 2000) } : null,
    response_status: outcome.status,
    response_body: outcome.body,
    duration_ms: Date.now() - startedAt,
    error_message: outcome.error ?? null,
  });

  return new Response(JSON.stringify(outcome.body), {
    status: outcome.status,
    headers: { "Content-Type": JSON_CONTENT_TYPE, "Cache-Control": "no-store" },
  });
}
