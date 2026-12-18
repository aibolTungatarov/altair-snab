"use server";

import { revalidatePath } from "next/cache";

import { getApprovedPartner } from "@/lib/auth";
import { formatPhone, normalizePhone } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/types";
import { profilePhoneSchema } from "@/lib/validators";

/** Смена телефона контактного лица: только своя строка profiles, запись admin-клиентом после проверки. */
export async function updatePhoneAction(phone: string): Promise<ActionResult<{ phone: string }>> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: "Сессия истекла или доступ к кабинету закрыт. Войдите снова." };

  const parsed = profilePhoneSchema.safeParse({ phone });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Проверьте телефон";
    return { ok: false, error: message, fieldErrors: { phone: message } };
  }
  const normalized = normalizePhone(parsed.data.phone);
  if (!normalized) {
    const message = "Укажите телефон в формате +7 (900) 000-00-00";
    return { ok: false, error: message, fieldErrors: { phone: message } };
  }
  if (normalized === user.profile.phone) return { ok: true, data: { phone: normalized }, message: "Телефон не изменился" };

  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ phone: normalized }).eq("id", user.id);
  if (error) return { ok: false, error: "Не удалось сохранить телефон. Попробуйте ещё раз." };

  revalidatePath("/portal/profile");
  return { ok: true, data: { phone: normalized }, message: `Телефон сохранён: ${formatPhone(normalized)}` };
}
