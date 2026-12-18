"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";

import { homePathFor, resolveNextPath } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_MODE, DEMO_PASSWORD, type DemoAccountKey } from "@/lib/constants";
import { normalizePhone } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Company, CurrentUser, Profile } from "@/lib/types";
import { loginSchema, registerSchema, type LoginValues, type RegisterInput } from "@/lib/validators";

const GENERIC_ERROR = "Не удалось выполнить запрос. Попробуйте ещё раз через минуту.";

/** Профиль и компания только что вошедшего пользователя (тем же клиентом, под RLS). */
async function loadSignedInUser(supabase: SupabaseClient, userId: string, email: string): Promise<CurrentUser | null> {
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
  if (!profile) return null;
  let company: Company | null = null;
  if (profile.company_id) {
    const { data } = await supabase.from("companies").select("*").eq("id", profile.company_id).maybeSingle<Company>();
    company = data ?? null;
  }
  return { id: userId, email, profile, company };
}

async function signInAndResolve(email: string, password: string, next?: string | null): Promise<ActionResult<{ path: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    if (error?.code === "invalid_credentials" || error?.status === 400) {
      return { ok: false, error: "Неверный e-mail или пароль. Проверьте данные и попробуйте снова." };
    }
    if (error?.status === 429) {
      return { ok: false, error: "Слишком много попыток входа. Подождите минуту и попробуйте снова." };
    }
    return { ok: false, error: GENERIC_ERROR };
  }

  const user = await loadSignedInUser(supabase, data.user.id, data.user.email ?? email);
  if (!user) {
    await supabase.auth.signOut();
    return { ok: false, error: "Для этой учётной записи не найден профиль. Напишите нам — поможем восстановить доступ." };
  }

  revalidatePath("/", "layout");
  return { ok: true, data: { path: next ? resolveNextPath(next, user) : homePathFor(user) } };
}

/** Вход по e-mail и паролю. При успехе — редирект в раздел пользователя. */
export async function signInAction(values: LoginValues, next?: string | null): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Проверьте e-mail и пароль" };
  }
  const result = await signInAndResolve(parsed.data.email, parsed.data.password, next);
  if (!result.ok) return result;
  redirect(result.data?.path ?? "/");
}

/** Мгновенный вход под демо-учёткой (только при NEXT_PUBLIC_DEMO_MODE=true). */
export async function demoSignInAction(key: DemoAccountKey): Promise<ActionResult> {
  if (!DEMO_MODE) return { ok: false, error: "Демо-доступ отключён." };
  const account = DEMO_ACCOUNTS[key];
  if (!account) return { ok: false, error: "Неизвестная демо-учётка." };
  const result = await signInAndResolve(account.email, DEMO_PASSWORD);
  if (!result.ok) {
    return { ok: false, error: "Не удалось войти под демо-учёткой. Возможно, демо-данные ещё не загружены." };
  }
  redirect(result.data?.path ?? "/");
}

/**
 * Заявка на партнёрство: создаёт пользователя, компанию (pending) и профиль (partner),
 * при ошибке откатывает созданное, затем входит и ведёт на /pending. Писем не отправляет.
 */
export async function registerAction(values: RegisterInput): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "");
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { ok: false, error: "Проверьте поля формы: в них есть ошибки.", fieldErrors };
  }
  const v = parsed.data;
  const phone = normalizePhone(v.phone) ?? v.phone;

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, error: GENERIC_ERROR };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: v.email,
    password: v.password,
    email_confirm: true,
    user_metadata: { full_name: v.fullName },
  });

  if (createError || !created.user) {
    const code = createError?.code ?? "";
    const message = createError?.message ?? "";
    if (code === "email_exists" || code === "user_already_exists" || /already (been )?registered|already exists/i.test(message)) {
      return {
        ok: false,
        error: "Пользователь с таким e-mail уже зарегистрирован. Войдите в кабинет или укажите другой адрес.",
        fieldErrors: { email: "Этот e-mail уже занят" },
      };
    }
    if (code === "weak_password") {
      return { ok: false, error: "Пароль слишком простой. Придумайте более сложный.", fieldErrors: { password: "Слишком простой пароль" } };
    }
    if (code === "email_address_invalid" || code === "validation_failed") {
      return { ok: false, error: "Проверьте e-mail: такой адрес не подходит.", fieldErrors: { email: "Некорректный e-mail" } };
    }
    return { ok: false, error: GENERIC_ERROR };
  }

  const userId = created.user.id;
  let companyId: string | null = null;

  const rollback = async () => {
    if (companyId) await admin.from("companies").delete().eq("id", companyId);
    await admin.auth.admin.deleteUser(userId);
  };

  try {
    const { data: company, error: companyError } = await admin
      .from("companies")
      .insert({
        name: v.companyName,
        inn: v.inn,
        kpp: v.kpp || null,
        legal_address: v.legalAddress,
        city: v.city,
        phone,
        email: v.email,
        website: v.website || null,
        business_type: v.businessType,
        comment: v.comment || null,
        status: "pending",
      })
      .select("id")
      .single<{ id: string }>();
    if (companyError || !company) throw new Error(companyError?.message ?? "company insert failed");
    companyId = company.id;

    const { error: profileError } = await admin.from("profiles").insert({
      id: userId,
      role: "partner",
      full_name: v.fullName,
      phone,
      job_title: v.jobTitle || null,
      company_id: companyId,
    });
    if (profileError) throw new Error(profileError.message);
  } catch (error) {
    console.error("[register] rollback:", error instanceof Error ? error.message : error);
    await rollback();
    return { ok: false, error: "Не удалось сохранить заявку. Попробуйте ещё раз через минуту." };
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
  revalidatePath("/", "layout");
  if (signInError) redirect("/login?registered=1");
  redirect("/pending");
}
