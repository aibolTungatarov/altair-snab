import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`✗ Не задана переменная ${name}. Заполните .env.local по образцу .env.example.`);
    process.exit(1);
  }
  return value;
}

/** Подключение к Postgres для скриптов db:* (строка Session pooler из DATABASE_URL). */
export function connect() {
  return postgres(requireEnv("DATABASE_URL"), {
    max: 1,
    prepare: false,
    onnotice: () => {},
  });
}

export type Sql = ReturnType<typeof connect>;
