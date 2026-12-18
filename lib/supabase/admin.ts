import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Admin-клиент с секретным ключом: обходит RLS.
 * Использовать только на сервере и только ПОСЛЕ проверки прав в коде (SPEC §4, §5).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    throw new Error("Не заданы NEXT_PUBLIC_SUPABASE_URL или SUPABASE_SECRET_KEY");
  }
  return createSupabaseClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}
