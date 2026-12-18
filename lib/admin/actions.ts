"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getUserWithRole } from "@/lib/auth";
import { retryExchange, sendOrderToOneC, syncCompanyToOneC } from "@/lib/exchange";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult, CompanyStatus } from "@/lib/types";
import { approveCompanySchema, rejectCompanySchema, uuidSchema } from "@/lib/validators";

/*
 * Server Actions админ-панели. Каждое действие само проверяет роль администратора
 * и только после этого пишет данные admin-клиентом.
 */

const FORBIDDEN: ActionResult<never> = {
  ok: false,
  error: "Недостаточно прав. Войдите как администратор и повторите действие.",
};
const DB_ERROR = "Не удалось сохранить изменения. Попробуйте ещё раз.";

export type OneCSyncInfo = { onecOk: boolean; onecMessage: string; logId: string | null };

const ONEC_DELAYED =
  "Передача контрагента в 1С задерживается — повторите из журнала обмена или из карточки партнёра";

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Проверьте введённые данные";
}

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

/** Меняет статус компании, только если он сейчас один из ожидаемых (защита от гонок). */
async function updateCompany(
  companyId: string,
  expected: CompanyStatus[],
  patch: Record<string, unknown>,
): Promise<"ok" | "conflict" | "error"> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("companies")
    .update(patch)
    .eq("id", companyId)
    .in("status", expected)
    .select("id");
  if (error) return "error";
  return data && data.length > 0 ? "ok" : "conflict";
}

const CONFLICT = "Статус заявки уже изменился. Обновите страницу и проверьте данные.";

async function syncCounterparty(companyId: string): Promise<OneCSyncInfo> {
  const result = await syncCompanyToOneC(companyId);
  return result.ok
    ? { onecOk: true, onecMessage: "Контрагент создан в 1С", logId: result.logId }
    : { onecOk: false, onecMessage: ONEC_DELAYED, logId: result.logId };
}

/* ===== Партнёры ===== */

export async function approveCompanyAction(input: {
  companyId: string;
  discountPercent: number;
}): Promise<ActionResult<OneCSyncInfo>> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const parsed = approveCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const outcome = await updateCompany(parsed.data.companyId, ["pending", "rejected"], {
    status: "approved",
    discount_percent: parsed.data.discountPercent,
    reject_reason: null,
    reviewed_at: new Date().toISOString(),
    reviewed_by: user.id,
  });
  if (outcome === "error") return { ok: false, error: DB_ERROR };
  if (outcome === "conflict") return { ok: false, error: CONFLICT };

  const sync = await syncCounterparty(parsed.data.companyId);
  revalidateAdmin();
  return { ok: true, message: "Партнёр одобрен", data: sync };
}

export async function rejectCompanyAction(input: { companyId: string; reason: string }): Promise<ActionResult> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const parsed = rejectCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const outcome = await updateCompany(parsed.data.companyId, ["pending"], {
    status: "rejected",
    reject_reason: parsed.data.reason,
    reviewed_at: new Date().toISOString(),
    reviewed_by: user.id,
  });
  if (outcome === "error") return { ok: false, error: DB_ERROR };
  if (outcome === "conflict") return { ok: false, error: CONFLICT };

  revalidateAdmin();
  return { ok: true, message: "Заявка отклонена. Партнёр увидит причину на экране заявки." };
}

export async function setCompanyBlockedAction(input: {
  companyId: string;
  blocked: boolean;
}): Promise<ActionResult> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const id = uuidSchema.safeParse(input.companyId);
  if (!id.success) return { ok: false, error: firstIssue(id.error) };

  const outcome = input.blocked
    ? await updateCompany(id.data, ["approved"], {
        status: "blocked",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
    : await updateCompany(id.data, ["blocked"], {
        status: "approved",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      });
  if (outcome === "error") return { ok: false, error: DB_ERROR };
  if (outcome === "conflict") return { ok: false, error: CONFLICT };

  revalidateAdmin();
  return {
    ok: true,
    message: input.blocked
      ? "Партнёр заблокирован: вход в кабинет и заказы недоступны"
      : "Партнёр разблокирован: доступ к кабинету восстановлен",
  };
}

export async function updateDiscountAction(input: {
  companyId: string;
  discountPercent: number;
}): Promise<ActionResult> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const parsed = approveCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const outcome = await updateCompany(parsed.data.companyId, ["approved"], {
    discount_percent: parsed.data.discountPercent,
  });
  if (outcome === "error") return { ok: false, error: DB_ERROR };
  if (outcome === "conflict") return { ok: false, error: "Скидку можно изменить только одобренному партнёру." };

  revalidateAdmin();
  return { ok: true, message: "Скидка сохранена. Новые цены действуют для следующих заказов." };
}

export async function syncCompanyAction(companyId: string): Promise<ActionResult<OneCSyncInfo>> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const id = uuidSchema.safeParse(companyId);
  if (!id.success) return { ok: false, error: firstIssue(id.error) };

  const admin = createAdminClient();
  const { data, error } = await admin.from("companies").select("status").eq("id", id.data).maybeSingle();
  if (error) return { ok: false, error: DB_ERROR };
  if (!data) return { ok: false, error: "Компания не найдена" };
  if ((data as { status: CompanyStatus }).status !== "approved") {
    return { ok: false, error: "В 1С передаются только одобренные партнёры." };
  }

  const sync = await syncCounterparty(id.data);
  revalidateAdmin();
  return { ok: true, data: sync };
}

/* ===== Заказы и журнал обмена ===== */

export async function resendOrderAction(orderId: string): Promise<ActionResult<{ logId: string | null }>> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const id = uuidSchema.safeParse(orderId);
  if (!id.success) return { ok: false, error: firstIssue(id.error) };

  const admin = createAdminClient();
  const { data, error } = await admin.from("orders").select("exchange_status").eq("id", id.data).maybeSingle();
  if (error) return { ok: false, error: DB_ERROR };
  if (!data) return { ok: false, error: "Заказ не найден" };
  if ((data as { exchange_status: string }).exchange_status === "synced") {
    return { ok: false, error: "Заказ уже передан в 1С — повторная отправка не нужна." };
  }

  const result = await sendOrderToOneC(id.data);
  revalidateAdmin();
  if (!result.ok) {
    return { ok: false, error: `1С не приняла заказ: ${result.error ?? "неизвестная ошибка"}` };
  }
  return { ok: true, message: "Заказ передан в 1С", data: { logId: result.logId } };
}

export async function retryExchangeAction(logId: string): Promise<ActionResult<{ logId: string | null }>> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const id = uuidSchema.safeParse(logId);
  if (!id.success) return { ok: false, error: firstIssue(id.error) };

  const result = await retryExchange(id.data);
  revalidateAdmin();
  if (!result.ok) {
    return { ok: false, error: `Повтор не удался: ${result.error ?? "неизвестная ошибка"}` };
  }
  return { ok: true, message: "Операция повторена успешно", data: { logId: result.logId } };
}

/* ===== Обращения ===== */

export async function setLeadProcessedAction(input: { leadId: string; processed: boolean }): Promise<ActionResult> {
  const user = await getUserWithRole("admin");
  if (!user) return FORBIDDEN;

  const id = uuidSchema.safeParse(input.leadId);
  if (!id.success) return { ok: false, error: firstIssue(id.error) };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("leads")
    .update({ is_processed: input.processed })
    .eq("id", id.data)
    .select("id");
  if (error) return { ok: false, error: DB_ERROR };
  if (!data || data.length === 0) return { ok: false, error: "Обращение не найдено" };

  revalidateAdmin();
  return { ok: true, message: input.processed ? "Обращение отмечено как обработанное" : "Обращение возвращено в работу" };
}
