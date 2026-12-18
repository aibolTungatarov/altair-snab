import "server-only";

import { EXCHANGE_STUB_MESSAGE } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Контракт обмена с 1С (SPEC §7.4). Сигнатуры заморожены на этапе 1.
 * Здесь — заглушки: пишут в журнал запись «в очереди» и возвращают ok: false.
 * Реализацию делает этап 2D, не меняя сигнатур.
 */

export type ExchangeResult = { ok: boolean; logId: string | null; error?: string };

type StubEntry = {
  operation: "order.create" | "counterparty.create";
  entity_type: "order" | "company";
  entity_id: string;
  entity_label: string | null;
  attempt?: number;
  parent_id?: string | null;
};

async function writeStubLog(entry: StubEntry): Promise<ExchangeResult> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("exchange_log")
      .insert({
        direction: "outbound",
        operation: entry.operation,
        entity_type: entry.entity_type,
        entity_id: entry.entity_id,
        entity_label: entry.entity_label,
        status: "pending",
        error_message: EXCHANGE_STUB_MESSAGE,
        attempt: entry.attempt ?? 1,
        parent_id: entry.parent_id ?? null,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) return { ok: false, logId: null, error: EXCHANGE_STUB_MESSAGE };
    return { ok: false, logId: data.id, error: EXCHANGE_STUB_MESSAGE };
  } catch {
    return { ok: false, logId: null, error: EXCHANGE_STUB_MESSAGE };
  }
}

/** Передать заказ в 1С. Никогда не бросает исключений. */
export async function sendOrderToOneC(orderId: string): Promise<ExchangeResult> {
  let label: string | null = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("orders").select("number").eq("id", orderId).maybeSingle<{ number: string }>();
    label = data?.number ?? null;
  } catch {
    label = null;
  }
  return writeStubLog({ operation: "order.create", entity_type: "order", entity_id: orderId, entity_label: label });
}

/** Создать/обновить контрагента в 1С для компании. Никогда не бросает. */
export async function syncCompanyToOneC(companyId: string): Promise<ExchangeResult> {
  let label: string | null = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("companies").select("name").eq("id", companyId).maybeSingle<{ name: string }>();
    label = data?.name ?? null;
  } catch {
    label = null;
  }
  return writeStubLog({
    operation: "counterparty.create",
    entity_type: "company",
    entity_id: companyId,
    entity_label: label,
  });
}

/** Повторить операцию из журнала (только status='error'). Создаёт новую запись с parent_id и attempt+1. */
export async function retryExchange(logId: string): Promise<ExchangeResult> {
  try {
    const admin = createAdminClient();
    const { data: source } = await admin
      .from("exchange_log")
      .select("id, operation, entity_type, entity_id, entity_label, status, attempt, parent_id")
      .eq("id", logId)
      .maybeSingle<{
        id: string;
        operation: string;
        entity_type: string | null;
        entity_id: string | null;
        entity_label: string | null;
        status: string;
        attempt: number;
        parent_id: string | null;
      }>();
    if (!source) return { ok: false, logId: null, error: "Запись журнала не найдена" };
    if (source.status !== "error") {
      return { ok: false, logId: null, error: "Повторить можно только операцию, завершившуюся ошибкой" };
    }
    if (
      !source.entity_id ||
      (source.operation !== "order.create" && source.operation !== "counterparty.create")
    ) {
      return { ok: false, logId: null, error: "Эту операцию нельзя повторить" };
    }
    return writeStubLog({
      operation: source.operation,
      entity_type: source.operation === "order.create" ? "order" : "company",
      entity_id: source.entity_id,
      entity_label: source.entity_label,
      attempt: source.attempt + 1,
      parent_id: source.parent_id ?? source.id,
    });
  } catch {
    return { ok: false, logId: null, error: EXCHANGE_STUB_MESSAGE };
  }
}
