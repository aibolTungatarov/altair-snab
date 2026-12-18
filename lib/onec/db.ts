import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { OnecSettings } from "@/lib/types";

/*
 * «База 1С» эмулятора: таблицы onec_*. Сюда обращается только код эмулятора
 * (app/1c, app/api/1c, lib/onec). Таблицы сайта эмулятор не трогает (SPEC §7.1).
 */
export function onecDb() {
  return createAdminClient();
}

export const DEFAULT_ONEC_SETTINGS: OnecSettings = {
  id: 1,
  is_available: true,
  latency_ms: 400,
  updated_at: new Date(0).toISOString(),
};

export const MAX_LATENCY_MS = 15_000;

export async function getOnecSettings(): Promise<OnecSettings> {
  const { data } = await onecDb().from("onec_settings").select("*").eq("id", 1).maybeSingle<OnecSettings>();
  return data ?? DEFAULT_ONEC_SETTINGS;
}
