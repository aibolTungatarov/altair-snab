import { config } from "dotenv";
import postgres from "postgres";

/* Проверка .env.local без вывода значений. */
config({ path: ".env.local", quiet: true });

const REQUIRED = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DATABASE_URL",
  "NEXT_PUBLIC_DEMO_MODE",
  "ONEC_USERNAME",
  "ONEC_PASSWORD",
  "EXCHANGE_WEBHOOK_SECRET",
];
const OPTIONAL = ["ONEC_BASE_URL"];

let failed = false;
const ok = (name: string, text = "OK") => console.log(`✓ ${name}: ${text}`);
const bad = (name: string, text: string) => {
  failed = true;
  console.log(`✗ ${name}: ${text}`);
};

async function main() {
  for (const name of [...REQUIRED, ...OPTIONAL]) {
    const value = process.env[name] ?? "";
    if (!value) {
      if (OPTIONAL.includes(name)) ok(name, "пусто (используется встроенный эмулятор)");
      else bad(name, "не задана");
      continue;
    }
    if (/ВСТАВИТЬ|[\[\]]/i.test(value)) bad(name, "похоже на незаполненный шаблон (есть «ВСТАВИТЬ» или квадратные скобки)");
    else if (value !== value.trim()) bad(name, "лишние пробелы в начале или конце");
    else ok(name, "задана");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) ok("Формат URL Supabase");
  else bad("Формат URL Supabase", "ожидается https://<ref>.supabase.co");

  if (process.env.DATABASE_URL) {
    const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });
    try {
      const [row] = await sql<{ v: string; u: string }[]>`select current_setting('server_version') as v, current_user as u`;
      ok("Подключение к Postgres", `PostgreSQL ${row.v}`);
    } catch (error) {
      bad("Подключение к Postgres", error instanceof Error ? error.message : String(error));
    } finally {
      await sql.end({ timeout: 2 });
    }
  }

  const base = url.replace(/\/$/, "");
  for (const [label, key] of [
    ["Публичный ключ", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY],
    ["Секретный ключ", process.env.SUPABASE_SECRET_KEY],
  ] as const) {
    if (!key || !base) continue;
    try {
      const res = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } });
      if (res.ok) ok(label, "принят Supabase Auth");
      else bad(label, `Supabase ответил ${res.status}`);
    } catch (error) {
      bad(label, error instanceof Error ? error.message : String(error));
    }
  }
  if (process.env.SUPABASE_SECRET_KEY && base) {
    try {
      const res = await fetch(`${base}/auth/v1/admin/users?per_page=1`, {
        headers: { apikey: process.env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${process.env.SUPABASE_SECRET_KEY}` },
      });
      if (res.ok) ok("Секретный ключ: Admin API");
      else bad("Секретный ключ: Admin API", `Supabase ответил ${res.status} — это не secret/service_role ключ?`);
    } catch (error) {
      bad("Секретный ключ: Admin API", error instanceof Error ? error.message : String(error));
    }
  }

  process.exit(failed ? 1 : 0);
}

main();
