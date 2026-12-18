import { createBrowserClient } from "@supabase/ssr";

/** Клиент Supabase для Client Components (singleton внутри @supabase/ssr). */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
