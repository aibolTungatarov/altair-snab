import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Company, CurrentUser, Profile, UserRole } from "@/lib/types";

/**
 * Текущий пользователь с профилем и компанией или null.
 * Личность подтверждается через getClaims() (проверка подписи JWT), профиль и компания читаются под RLS.
 * Кэшируется на время одного запроса.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle<Profile>();
  if (!profile) return null;

  let company: Company | null = null;
  if (profile.company_id) {
    const { data: companyRow } = await supabase
      .from("companies")
      .select("*")
      .eq("id", profile.company_id)
      .maybeSingle<Company>();
    company = companyRow ?? null;
  }

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    profile,
    company,
  };
});

/** Куда вести пользователя после входа (SPEC §4). */
export function homePathFor(user: Pick<CurrentUser, "profile" | "company"> | null): string {
  if (!user) return "/login";
  switch (user.profile.role) {
    case "admin":
      return "/admin";
    case "manager":
      return "/1c";
    default:
      return user.company?.status === "approved" ? "/portal" : "/pending";
  }
}

export function isApprovedPartner(user: Pick<CurrentUser, "profile" | "company"> | null): boolean {
  return Boolean(user && user.profile.role === "partner" && user.company?.status === "approved");
}

/** Требует входа. Гостя отправляет на /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Требует одну из ролей. Гостя — на /login, остальных — в их раздел. */
export async function requireRole(...roles: UserRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.profile.role)) redirect(homePathFor(user));
  return user;
}

/** Требует партнёра с одобренной компанией. Возвращает пользователя с гарантированной компанией. */
export async function requireApprovedPartner(): Promise<CurrentUser & { company: Company }> {
  const user = await requireUser();
  if (!isApprovedPartner(user) || !user.company) redirect(homePathFor(user));
  return user as CurrentUser & { company: Company };
}

/**
 * Проверки для Server Actions и Route Handlers: не делают redirect, а возвращают null,
 * чтобы действие могло ответить понятной ошибкой.
 */
export async function getUserWithRole(...roles: UserRole[]): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.profile.role)) return null;
  return user;
}

export async function getApprovedPartner(): Promise<(CurrentUser & { company: Company }) | null> {
  const user = await getCurrentUser();
  if (!isApprovedPartner(user) || !user?.company) return null;
  return user as CurrentUser & { company: Company };
}

/** Безопасный адрес возврата после входа: только внутренние пути раздела пользователя. */
export function resolveNextPath(next: string | null | undefined, user: CurrentUser): string {
  const home = homePathFor(user);
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return home;
  const allowed = user.profile.role === "admin" ? ["/admin", "/1c"] : [home];
  const path = next.split("?")[0];
  return allowed.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) ? next : home;
}
