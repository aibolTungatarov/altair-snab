"use server";

import { normalizePhone } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/types";
import { leadSchema } from "@/lib/validators";

const LEAD_SOURCE = "contacts";
/** Одинаковое обращение в этот промежуток считаем повторной отправкой и второй раз не сохраняем. */
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

export type LeadInput = {
  name: string;
  company?: string;
  phone?: string;
  email?: string;
  message: string;
  consent: boolean;
};

/**
 * Обращение с публичной страницы «Контакты» → таблица leads.
 * Доступно гостю, поэтому права не проверяются; запись — admin-клиентом (у leads нет политик RLS).
 * `trap` — скрытое поле-ловушка: люди его не видят и не заполняют, боты — заполняют.
 */
export async function submitLeadAction(values: LeadInput, trap: string): Promise<ActionResult> {
  if (trap.trim() !== "") {
    return { ok: true, message: "Спасибо! Мы получили ваше обращение." };
  }

  const parsed = leadSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { ok: false, error: "Проверьте поля формы: в них есть ошибки.", fieldErrors };
  }

  const data = parsed.data;
  const row = {
    name: data.name,
    company: data.company || null,
    phone: data.phone ? normalizePhone(data.phone) : null,
    email: data.email ? data.email.toLowerCase() : null,
    message: data.message,
    source: LEAD_SOURCE,
  };

  try {
    const supabase = createAdminClient();

    const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
    let duplicate = supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("source", LEAD_SOURCE)
      .eq("name", row.name)
      .eq("message", row.message)
      .gte("created_at", since);
    duplicate = row.phone ? duplicate.eq("phone", row.phone) : duplicate.is("phone", null);
    duplicate = row.email ? duplicate.eq("email", row.email) : duplicate.is("email", null);
    const { count } = await duplicate;
    if (count && count > 0) {
      return { ok: true, message: "Это обращение уже у нас — менеджер ответит в ближайшее время." };
    }

    const { error } = await supabase.from("leads").insert(row);
    if (error) {
      console.error("Не удалось сохранить обращение", error.message);
      return { ok: false, error: "Не удалось отправить сообщение. Попробуйте ещё раз или позвоните нам." };
    }
  } catch (error) {
    console.error("Не удалось сохранить обращение", error);
    return { ok: false, error: "Не удалось отправить сообщение. Попробуйте ещё раз или позвоните нам." };
  }

  return { ok: true, message: "Спасибо! Менеджер ответит в течение рабочего дня." };
}
