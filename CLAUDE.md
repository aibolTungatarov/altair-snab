# Альтаир Снаб — памятка для агентов

Демо: корпоративный сайт + B2B-портал партнёров + обмен с 1С (эмулятор).
**Единый источник правды — [docs/SPEC.md](docs/SPEC.md).** Если задача противоречит спецификации — права спецификация.
Что уже сделано и как этим пользоваться — [docs/handoff/01-foundation.md](docs/handoff/01-foundation.md).

@AGENTS.md

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер (Turbopack). Порт 3000 занят основным сервером, субагенты — `npm run dev -- -p 300N` |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run build` | production-сборка |
| `npm run db:migrate` | применяет новые файлы `db/migrations/*.sql`, ведёт таблицу `_migrations` |
| `npm run db:seed` | идемпотентный сид демо-данных |
| `npm run db:reset` | миграции + очистка всех данных и пользователей сайта + сид. **Только этапы 1 и 3** |
| `npm run check:env` | проверка `.env.local` без вывода значений |
| `npm run check:rls` | проверка политик RLS под анонимом и партнёром |
| `npm run smoke:exchange -- <адрес>` | проверка контракта обмена с 1С на запущенном сервере |
| `npm run e2e:demo -- <адрес>` | сквозной сценарий демо в браузере, после него — `db:reset` |

Готовность этапа: `typecheck`, `lint`, `build` без ошибок + проверка своих экранов в браузере (SPEC §10).

## Стек (коротко)

Next.js 16.5 (App Router, `proxy.ts` вместо middleware, асинхронные `params`/`searchParams`/`cookies()`), React 19, TypeScript strict,
Tailwind v4, shadcn/ui (new-york, `radix-ui`, `cn` из пакета `cn` или `@/lib/utils`), Supabase (`@supabase/ssr`), zod 4, react-hook-form, sonner.
Cache Components выключены. Перед использованием API Next.js сверяйтесь с `node_modules/next/dist/docs/`.
Ошибка в `error.tsx` получает пропсы `{ error, retry }`. Типы страниц — глобальные `PageProps<"/route/[id]">`, `LayoutProps<"/route">`.

## Соглашения

- Интерфейс только на русском, на «вы». Пустые состояния, skeleton и ошибки — на каждом экране.
- Деньги — только `formatMoney()` / `<Money />`; даты — `formatDate()` / `formatDateTime()` из `lib/format.ts`.
- Статусы — только `<StatusBadge kind="order|exchange|company|log|onec" status=… />`; подписи и цвета в `lib/constants.ts`.
- Изображения товаров — `<ProductImage categorySlug=… />`. Внешних картинок и CDN нет.
- Мутации — Server Actions; каждый action и route handler **сам** проверяет права: `getApprovedPartner()` / `getUserWithRole()` из `lib/auth.ts`
  (не делают redirect, возвращают `null`). В layout и страницах — `requireApprovedPartner()` / `requireRole()`.
- Клиенты Supabase: `lib/supabase/server.ts` (от имени пользователя, RLS), `lib/supabase/client.ts` (браузер),
  `lib/supabase/admin.ts` (секретный ключ, только сервер, только после проверки прав).
- Все записи, кроме корзины, идут через admin-клиент. `/admin` и `/1c` читают данные admin-клиентом после `requireRole`.
- Результат Server Action для форм — тип `ActionResult` из `lib/types.ts`.
- Граница обмена (SPEC §7.1): код сайта не трогает таблицы `onec_*`; код эмулятора (`app/1c`, `app/api/1c`, `lib/onec`)
  не пишет таблицы сайта — только через `/api/exchange/1c/*`.
- Коммиты небольшие, сообщения на английском, conventional commits.
- Никаких `TODO`, «Lorem ipsum», английских строк в интерфейсе, закомментированного кода.

## Владение файлами (SPEC §3)

| Зона | Кто пишет |
|---|---|
| `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, `app/icon.svg` | общие, этап 1 |
| `app/(auth)/**`, `components/auth/**` | этап 1 |
| `app/(site)/**`, `components/site/**`, `public/**` | этап 2A |
| `app/portal/**`, `components/portal/**`, `lib/cart/**`, `lib/orders/**` | этап 2B |
| `app/admin/**`, `components/admin/**`, `lib/admin/**` | этап 2C |
| `app/1c/**`, `app/api/1c/**`, `app/api/exchange/**`, `components/onec/**`, `lib/exchange/**`, `lib/onec/**` | этап 2D |
| `components/ui/**`, `components/shared/**` | общие |
| `lib/supabase/**`, `lib/auth.ts`, `lib/auth-actions.ts`, `lib/constants.ts`, `lib/format.ts`, `lib/pricing.ts`, `lib/types.ts`, `lib/validators.ts`, `lib/utils.ts` | общие |
| `db/**`, `scripts/**`, `proxy.ts`, `next.config.ts`, `package.json`, `CLAUDE.md`, `docs/SPEC.md` | общие |

### Общие файлы заморожены

После этапа 1 существующие общие файлы **менять нельзя**. Разрешено только:

1. добавить новый файл в `components/ui` (`npx shadcn@latest add …`) или `components/shared`;
2. добавить зависимость в `package.json`;
3. добавить **аддитивную** миграцию `db/migrations/2xxx_<этап>_*.sql`;
4. добавить новый скрипт в `scripts/` (и npm-скрипт для него).

Каждое такое действие записывается в `docs/handoff/<этап>.md`. Если нужно изменить общий файл — опишите изменение в handoff,
его внесёт этап 3. Оболочки разделов (`app/<раздел>/layout.tsx`) и страницы-заглушки принадлежат своему этапу — их можно переписывать.

## Демо-учётки (пароль `Demo-2026!`)

`admin@altair-demo.com` → `/admin`, `manager@altair-demo.com` → `/1c`, `partner@altair-demo.com` → `/portal`,
`pending@altair-demo.com` и `rejected@altair-demo.com` → `/pending`.
