import "server-only";

import { CURRENCY, EXCHANGE_ACTOR, EXCHANGE_TIMEOUT_MS } from "@/lib/constants";
import { onecFetch, onecRequestHeaders, resolveOnecUrl, type OnecResponse } from "@/lib/exchange/client";
import { updateLog, writeLog } from "@/lib/exchange/log";
import { formatOneCDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Company, Json, Order, OrderItem } from "@/lib/types";

/*
 * Сценарии обмена сайт → 1С (SPEC §7.4). Сигнатуры заморожены на этапе 1.
 * Код сайта не обращается к таблицам onec_*: всё взаимодействие с учётной системой — по HTTP через onecFetch.
 */

export type ExchangeResult = { ok: boolean; logId: string | null; error?: string };

type RetryableOperation = "order.create" | "counterparty.create";

/** Место попытки в цепочке повторов: номер, ссылка на первую попытку, общий correlation_id. */
type Chain = { attempt: number; parentId: string | null; correlationId: string | null };

type ChainRow = {
  id: string;
  attempt: number;
  parent_id: string | null;
  correlation_id: string;
  status: string;
  created_at: string;
};

const ORDERS_PATH = "/odata/standard.odata/Document_ЗаказКлиента";
const COUNTERPARTIES_PATH = "/odata/standard.odata/Catalog_Контрагенты";
const FIRST_ATTEMPT: Chain = { attempt: 1, parentId: null, correlationId: null };
const UNEXPECTED_ERROR = "Не удалось выполнить обмен с 1С: внутренняя ошибка сайта";

type Admin = ReturnType<typeof createAdminClient>;

function fail(logId: string | null, error: string): ExchangeResult {
  return { ok: false, logId, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Текст ошибки из ответа 1С в формате odata.error. */
function odataErrorText(body: Json | null): string | null {
  if (!isRecord(body)) return null;
  const error = body["odata.error"];
  if (!isRecord(error)) return null;
  const message = error.message;
  if (typeof message === "string") return message;
  if (isRecord(message) && typeof message.value === "string") return message.value;
  return null;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Понятное человеку описание неудачного ответа 1С. */
function describeFailure(response: OnecResponse): string {
  if (response.errorKind === "timeout") {
    return `1С не ответила за ${EXCHANGE_TIMEOUT_MS / 1000} с: превышено время ожидания`;
  }
  if (response.errorKind === "config") return response.error ?? "Обмен с 1С не настроен";
  if (response.status === 0) {
    return `Не удалось связаться с 1С: ${response.error ? lowerFirst(response.error) : "сетевая ошибка"}`;
  }
  if (response.status === 401) return "1С отклонила авторизацию (401): проверьте логин и пароль обмена";

  const details = odataErrorText(response.body);
  if (details) return `1С ответила ${response.status}: ${lowerFirst(details)}`;
  if (response.status === 404) return "1С ответила 404: адрес обмена не найден, проверьте ONEC_BASE_URL";
  if (response.status >= 500) return `1С ответила ${response.status}: внутренняя ошибка учётной системы`;
  if (response.status >= 200 && response.status < 300) return "1С вернула неожиданный ответ: в нём нет ссылки на объект";
  return `1С ответила ${response.status}: запрос отклонён`;
}

/**
 * Цепочка для прямого вызова сценария: если последняя попытка по объекту не удалась,
 * новая запись продолжает её (attempt+1, parent_id на первую попытку); иначе начинается новая цепочка.
 */
async function chainForEntity(admin: Admin, operation: RetryableOperation, entityId: string): Promise<Chain> {
  const { data } = await admin
    .from("exchange_log")
    .select("id, attempt, parent_id, correlation_id, status, created_at")
    .eq("direction", "outbound")
    .eq("operation", operation)
    .eq("entity_id", entityId)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<ChainRow[]>();
  const latest = data?.[0];
  if (!latest || latest.status === "success") return FIRST_ATTEMPT;

  const rootId = latest.parent_id ?? latest.id;
  const chain = (data ?? []).filter((row) => row.id === rootId || row.parent_id === rootId);
  return {
    attempt: Math.max(...chain.map((row) => row.attempt)) + 1,
    parentId: rootId,
    correlationId: latest.correlation_id,
  };
}

/** Цепочка для повтора конкретной записи журнала. */
async function chainForLog(
  admin: Admin,
  source: Pick<ChainRow, "id" | "attempt" | "parent_id" | "correlation_id">,
): Promise<Chain> {
  const rootId = source.parent_id ?? source.id;
  const { data } = await admin
    .from("exchange_log")
    .select("attempt")
    .or(`id.eq.${rootId},parent_id.eq.${rootId}`)
    .returns<{ attempt: number }[]>();
  const maxAttempt = Math.max(source.attempt, ...(data ?? []).map((row) => row.attempt));
  return { attempt: maxAttempt + 1, parentId: rootId, correlationId: source.correlation_id };
}

async function runCompanySync(companyId: string, forcedChain?: Chain): Promise<ExchangeResult> {
  const admin = createAdminClient();
  const { data: company } = await admin.from("companies").select("*").eq("id", companyId).maybeSingle<Company>();
  if (!company) return fail(null, "Компания не найдена");

  const chain = forcedChain ?? (await chainForEntity(admin, "counterparty.create", company.id));
  const requestBody = {
    Description: company.name,
    ИНН: company.inn,
    КПП: company.kpp ?? "",
    ЮридическийАдрес: company.legal_address ?? "",
    Телефон: company.phone ?? "",
    Email: company.email ?? "",
    ВнешнийИдентификатор: company.id,
  };

  const logId = await writeLog({
    direction: "outbound",
    operation: "counterparty.create",
    status: "pending",
    entity_type: "company",
    entity_id: company.id,
    entity_label: company.name,
    method: "POST",
    url: (await resolveOnecUrl(COUNTERPARTIES_PATH)) ?? COUNTERPARTIES_PATH,
    request_headers: onecRequestHeaders(),
    request_body: requestBody,
    attempt: chain.attempt,
    parent_id: chain.parentId,
    correlation_id: chain.correlationId,
  });

  const response = await onecFetch(COUNTERPARTIES_PATH, { method: "POST", body: requestBody });
  const body = isRecord(response.body) ? response.body : null;
  const refKey = typeof body?.Ref_Key === "string" ? body.Ref_Key : null;
  const code = typeof body?.Code === "string" ? body.Code : null;
  const accepted = (response.status === 200 || response.status === 201) && refKey !== null;

  if (!accepted) {
    const error = describeFailure(response);
    await updateLog(logId, {
      status: "error",
      response_status: response.status || null,
      response_body: response.body,
      duration_ms: response.durationMs,
      error_message: error,
    });
    return fail(logId, error);
  }

  const { error: updateError } = await admin
    .from("companies")
    .update({ onec_ref: refKey, onec_code: code })
    .eq("id", company.id);
  const saveError = updateError ? "Контрагент создан в 1С, но не удалось сохранить ссылку на сайте" : null;

  await updateLog(logId, {
    status: saveError ? "error" : "success",
    response_status: response.status,
    response_body: response.body,
    duration_ms: response.durationMs,
    error_message: saveError,
  });
  return saveError ? fail(logId, saveError) : { ok: true, logId };
}

/**
 * Помечает заказ ошибкой обмена. Заказ, по которому документ в 1С уже создан, не трогаем:
 * неудачная повторная отправка не должна превращать переданный заказ в «ошибку обмена».
 */
async function markOrderError(admin: Admin, order: Pick<Order, "id" | "onec_ref">, error: string): Promise<void> {
  if (order.onec_ref) return;
  await admin.from("orders").update({ exchange_status: "error", exchange_error: error }).eq("id", order.id);
}

async function runOrderExchange(orderId: string, forcedChain?: Chain): Promise<ExchangeResult> {
  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle<Order>();
  if (!order) return fail(null, "Заказ не найден");
  if (order.status === "cancelled" && !order.onec_ref) {
    return fail(null, "Заказ отменён до передачи в 1С — отправка не требуется");
  }

  const [{ data: items }, { data: companyRow }] = await Promise.all([
    admin.from("order_items").select("*").eq("order_id", order.id).order("line_no").returns<OrderItem[]>(),
    admin.from("companies").select("*").eq("id", order.company_id).maybeSingle<Company>(),
  ]);
  if (!companyRow) return fail(null, "Компания заказа не найдена");

  const chain = forcedChain ?? (await chainForEntity(admin, "order.create", order.id));
  const url = (await resolveOnecUrl(ORDERS_PATH)) ?? ORDERS_PATH;
  const requestHeaders = onecRequestHeaders({ "Idempotency-Key": order.id });

  let counterpartyKey = companyRow.onec_ref;
  if (!counterpartyKey) {
    const synced = await runCompanySync(companyRow.id);
    if (synced.ok) {
      const { data: fresh } = await admin
        .from("companies")
        .select("onec_ref")
        .eq("id", companyRow.id)
        .maybeSingle<{ onec_ref: string | null }>();
      counterpartyKey = fresh?.onec_ref ?? null;
    }
    if (!counterpartyKey) {
      const error = `Не удалось создать контрагента в 1С. ${synced.error ?? "Повторите отправку позже"}`;
      const logId = await writeLog({
        direction: "outbound",
        operation: "order.create",
        status: "error",
        entity_type: "order",
        entity_id: order.id,
        entity_label: order.number,
        method: "POST",
        url,
        request_headers: requestHeaders,
        error_message: error,
        attempt: chain.attempt,
        parent_id: chain.parentId,
        correlation_id: chain.correlationId,
      });
      await markOrderError(admin, order, error);
      return fail(logId, error);
    }
  }

  const productIds = (items ?? []).map((item) => item.product_id).filter((id): id is string => id !== null);
  const { data: products } = productIds.length
    ? await admin.from("products").select("id, onec_ref").in("id", productIds).returns<{ id: string; onec_ref: string }[]>()
    : { data: [] as { id: string; onec_ref: string }[] };
  const nomenclatureKey = new Map((products ?? []).map((product) => [product.id, product.onec_ref]));

  const requestBody = {
    Date: formatOneCDate(order.created_at),
    ВнешнийИдентификатор: order.id,
    НомерНаСайте: order.number,
    Контрагент_Key: counterpartyKey,
    СуммаДокумента: order.total,
    Валюта: CURRENCY.code,
    АдресДоставки: order.delivery_address ?? "",
    ЖелаемаяДатаОтгрузки: order.desired_date,
    Комментарий: order.comment ?? "",
    Товары: (items ?? []).map((item) => ({
      LineNumber: item.line_no,
      Номенклатура_Key: item.product_id ? (nomenclatureKey.get(item.product_id) ?? null) : null,
      Артикул: item.sku,
      Наименование: item.name,
      ЕдиницаИзмерения: item.unit,
      Количество: item.qty,
      Цена: item.price,
      Сумма: item.sum,
    })),
  };

  const logId = await writeLog({
    direction: "outbound",
    operation: "order.create",
    status: "pending",
    entity_type: "order",
    entity_id: order.id,
    entity_label: order.number,
    method: "POST",
    url,
    request_headers: requestHeaders,
    request_body: requestBody,
    attempt: chain.attempt,
    parent_id: chain.parentId,
    correlation_id: chain.correlationId,
  });

  const response = await onecFetch(ORDERS_PATH, {
    method: "POST",
    body: requestBody,
    headers: { "Idempotency-Key": order.id },
  });
  const body = isRecord(response.body) ? response.body : null;
  const refKey = typeof body?.Ref_Key === "string" ? body.Ref_Key : null;
  const docNumber = typeof body?.Number === "string" ? body.Number : null;
  const accepted = (response.status === 200 || response.status === 201) && refKey !== null && docNumber !== null;

  if (!accepted) {
    const error = describeFailure(response);
    await updateLog(logId, {
      status: "error",
      response_status: response.status || null,
      response_body: response.body,
      duration_ms: response.durationMs,
      error_message: error,
    });
    await markOrderError(admin, order, error);
    return fail(logId, error);
  }

  const { error: updateError } = await admin
    .from("orders")
    .update({ onec_ref: refKey, onec_number: docNumber, exchange_status: "synced", exchange_error: null })
    .eq("id", order.id);

  if (updateError) {
    const error = `Документ ${docNumber} создан в 1С, но не удалось обновить заказ на сайте. Повторите отправку`;
    await updateLog(logId, {
      status: "error",
      response_status: response.status,
      response_body: response.body,
      duration_ms: response.durationMs,
      error_message: error,
    });
    await markOrderError(admin, order, error);
    return fail(logId, error);
  }

  // Статус меняется только у нового заказа; условие в запросе защищает от дубля в истории при параллельных отправках.
  const { data: promoted } = await admin
    .from("orders")
    .update({ status: "accepted" })
    .eq("id", order.id)
    .eq("status", "new")
    .select("id")
    .returns<{ id: string }[]>();
  if (promoted && promoted.length > 0) {
    await admin.from("order_status_history").insert({
      order_id: order.id,
      status: "accepted",
      source: "1c",
      actor: EXCHANGE_ACTOR,
      comment: `Документ ${docNumber} создан`,
    });
  }

  await updateLog(logId, {
    status: "success",
    response_status: response.status,
    response_body: response.body,
    duration_ms: response.durationMs,
    error_message: null,
  });
  return { ok: true, logId };
}

/** Передать заказ в 1С. Никогда не бросает исключений. */
export async function sendOrderToOneC(orderId: string): Promise<ExchangeResult> {
  try {
    return await runOrderExchange(orderId);
  } catch (error) {
    console.error("Обмен с 1С: передача заказа —", error instanceof Error ? error.message : error);
    return fail(null, UNEXPECTED_ERROR);
  }
}

/** Создать/обновить контрагента в 1С для компании. Никогда не бросает. */
export async function syncCompanyToOneC(companyId: string): Promise<ExchangeResult> {
  try {
    return await runCompanySync(companyId);
  } catch (error) {
    console.error("Обмен с 1С: контрагент —", error instanceof Error ? error.message : error);
    return fail(null, UNEXPECTED_ERROR);
  }
}

/** Повторить операцию из журнала (только status='error'). Создаёт новую запись с parent_id и attempt+1. */
export async function retryExchange(logId: string): Promise<ExchangeResult> {
  try {
    const admin = createAdminClient();
    const { data: source } = await admin
      .from("exchange_log")
      .select("id, direction, operation, entity_id, status, attempt, parent_id, correlation_id")
      .eq("id", logId)
      .maybeSingle<{
        id: string;
        direction: string;
        operation: string;
        entity_id: string | null;
        status: string;
        attempt: number;
        parent_id: string | null;
        correlation_id: string;
      }>();
    if (!source) return fail(null, "Запись журнала не найдена");
    if (source.status !== "error") return fail(null, "Повторить можно только операцию, завершившуюся ошибкой");
    if (
      source.direction !== "outbound" ||
      !source.entity_id ||
      (source.operation !== "order.create" && source.operation !== "counterparty.create")
    ) {
      return fail(null, "Эту операцию нельзя повторить");
    }

    const chain = await chainForLog(admin, source);
    return source.operation === "order.create"
      ? await runOrderExchange(source.entity_id, chain)
      : await runCompanySync(source.entity_id, chain);
  } catch (error) {
    console.error("Обмен с 1С: повтор операции —", error instanceof Error ? error.message : error);
    return fail(null, UNEXPECTED_ERROR);
  }
}
