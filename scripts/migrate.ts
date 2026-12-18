import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { connect, type Sql } from "./_db";

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

/** Применяет новые файлы из db/migrations по порядку имён, ведёт таблицу _migrations. */
export async function migrate(sql: Sql): Promise<string[]> {
  await sql`
    create table if not exists public._migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `;
  await sql`alter table public._migrations enable row level security`;
  await sql`revoke all on public._migrations from anon, authenticated`;

  const applied = new Set((await sql<{ name: string }[]>`select name from public._migrations`).map((r) => r.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const done: string[] = [];

  for (const file of files) {
    if (applied.has(file)) continue;
    const body = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into public._migrations (name) values (${file})`;
    });
    console.log(`✓ применена ${file}`);
    done.push(file);
  }

  if (done.length === 0) console.log("✓ новых миграций нет");
  // Чтобы PostgREST сразу увидел новые таблицы и функции.
  await sql`notify pgrst, 'reload schema'`;
  return done;
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isMain) {
  const sql = connect();
  migrate(sql)
    .then(() => sql.end())
    .catch(async (error) => {
      console.error("✗ Ошибка миграции:", error instanceof Error ? error.message : error);
      await sql.end();
      process.exit(1);
    });
}
