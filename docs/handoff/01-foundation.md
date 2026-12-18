# Этап 1. Фундамент — handoff

Дата: 19.12.2026. Ветка: `main`. Спецификация: [docs/SPEC.md](../SPEC.md).

## Что сделано

- **Каркас**: Next.js 16.5.3 (App Router, Turbopack, TypeScript strict), React 19.3, Tailwind 4.3 (`@tailwindcss/turbopack`), ESLint 10.
  Cache Components и Partial Prefetching выключены (в шаблоне create-next-app они включены по умолчанию — убраны из `next.config.ts`).
- **shadcn/ui** (стиль new-york, пакет `radix-ui`): button, input, label, textarea, form, select, checkbox, switch, radio-group, card, badge,
  table, tabs, dialog, alert-dialog, sheet, dropdown-menu, popover, tooltip, separator, skeleton, avatar, scroll-area, breadcrumb,
  pagination, alert, sonner, command, calendar.
- **Дизайн-система** (`app/globals.css`): токены shadcn + бренд (`brand`, `navy-*`), статусы (`success|warning|info|danger|neutral` и `*-soft`),
  отдельная тема `.theme-onec`. Шрифты Manrope (заголовки, `font-heading`) и Inter (текст) с кириллицей. Только светлая тема.
- **Supabase**: `lib/supabase/{client,server,admin,proxy}.ts` по официальному гайду SSR (getClaims, cookies getAll/setAll с заголовками кэша),
  `proxy.ts` (обновление сессии; гость с `/portal`, `/admin`, `/1c`, `/pending` → `/login?next=…`), `lib/auth.ts`.
- **База**: `db/migrations/0001_init.sql` (схема SPEC §5 без изменений имён, 26 индексов, триггеры `updated_at`, `app_role()`,
  `app_company_id()`, `create_order_from_cart()`, RLS на всех таблицах, явные права ролей), `scripts/migrate.ts`, `db/seed.ts` + `db/seed-data.ts`,
  `scripts/reset.ts`.
- **Вход**: `/login` (форма + «Демо-доступ»), `/register` (2 шага, zod), `/pending` (статус, причина отказа, автообновление), выход.
- **Общие компоненты** и **lib** — см. ниже.
- **Контракт обмена**: `lib/exchange/index.ts` — заглушки с точными сигнатурами SPEC §7.4.
- **Оболочки и заглушки** для каждого маршрута SPEC §6.
- `CLAUDE.md`, `.env.example`, `.gitignore`, `app/not-found.tsx`, `app/error.tsx`, `app/icon.svg`.

## Как пользоваться (для этапов 2A–2D)

### Доступ и роли — `lib/auth.ts` (server-only)

| Функция | Где использовать |
|---|---|
| `getCurrentUser()` | везде на сервере; `{ id, email, profile, company } \| null`, кэш на запрос |
| `requireUser()`, `requireRole(...roles)`, `requireApprovedPartner()` | layout и страницы: делают `redirect()` |
| `getUserWithRole(...roles)`, `getApprovedPartner()` | Server Actions и Route Handlers: возвращают `null`, без redirect |
| `homePathFor(user)`, `isApprovedPartner(user)`, `resolveNextPath(next, user)` | маршрутизация после входа |

`lib/auth-actions.ts` — `signOutAction()`; готовая кнопка — `components/shared/SignOutButton`.

### Общие компоненты — `components/shared`

| Компонент | Назначение |
|---|---|
| `StatusBadge` (`kind`: `order`/`exchange`/`company`/`log`/`onec`), `ToneBadge` | единственный способ показать статус |
| `Money` | сумма через `formatMoney`; пропсы `strike`, `muted`, `decimals` |
| `ProductImage`, `CategoryIcon` | заглушка изображения по `categorySlug` или `icon`; размеры `xs/sm/md/lg` |
| `DataTable<T>` | серверная таблица: `columns`, `rows`, `rowKey`, `rowHref`, `rowClassName`, `empty`, `density` |
| `PageHeader` | заголовок страницы: `title`, `description`, `breadcrumbs`, `actions`, `badges` |
| `EmptyState` | пустое состояние: `icon`, `title`, `description`, `action`, `size="compact"` |
| `JsonViewer` | JSON с подсветкой и копированием (журнал обмена) |
| `AutoRefresh` | `router.refresh()` по таймеру (5 с по умолчанию), пауза на скрытой вкладке, `enabled` |
| `ConfirmDialog` | подтверждение с блокировкой кнопки: `trigger`, `title`, `onConfirm`, `destructive`, `children` |
| `AppShell`, `SidebarNav`, `MobileNavSheet`, `NavLink`, `NavIcon` | оболочка закрытых разделов; `AppShell` принимает `topbar` (слот для корзины) и `counters` |
| `Logo`, `LogoMark`, `SignOutButton`, `SectionStub` | логотип, выход, страница-заглушка |

Кнопка: добавлены вариант `variant="brand"` (оранжевый CTA) и размер `size="xl"`.

### lib

- `constants.ts` — `CURRENCY`, `TIMEZONE`, `COMPANY_INFO` (реквизиты, телефон, адреса), метаданные статусов (`ORDER_STATUS_META` и др.),
  `ONEC_TO_SITE_STATUS`, `EXCHANGE_OPERATION_LABELS`, `EXCHANGE_DIRECTION_LABELS`, `BUSINESS_TYPES`, `DEMO_ACCOUNTS`,
  навигация `SITE_NAV` / `PORTAL_NAV` / `ADMIN_NAV` / `ONEC_NAV`, `ORDER_CANCELLABLE_STATUSES`, `ORDER_ACTIVE_STATUSES`,
  `EXCHANGE_TIMEOUT_MS`, `AUTO_REFRESH_MS`, `EXCHANGE_ACTOR`.
- `format.ts` — `formatMoney`, `formatNumber`, `formatPercent`, `formatDate`, `formatDateLong`, `formatDateTime`, `formatTime`,
  `formatPhone`, `normalizePhone`, `formatQty`, `formatCount`, `pluralize`, `formatDuration`, `formatOneCDate`.
- `pricing.ts` — `partnerPrice`, `lineSum`, `calcTotals`, `snapQtyToPack`, `stockLevel`, `STOCK_LEVEL_LABELS`. Формулы совпадают с SQL.
- `types.ts` — типы строк всех таблиц, `CurrentUser`, `ActionResult<T>`.
- `validators.ts` — `loginSchema`, `registerSchema` (+ шаги), `leadSchema`, `cartQtySchema`, `checkoutSchema`, `profilePhoneSchema`,
  `approveCompanySchema`, `rejectCompanySchema`, `uuidSchema`, базовые `emailSchema`, `phoneSchema`, `innSchema`, `kppSchema`.

### База

- `create_order_from_cart(p_user, p_comment, p_delivery_address, p_desired_date)` вызывается только секретным ключом:
  `createAdminClient().rpc("create_order_from_cart", {...})`. Ошибки — `raise exception` с русским текстом
  («Корзина пуста», «Компания не одобрена…»), приходят в `error.message`.
- Роли `anon`/`authenticated` имеют только явно выданные права: `select` на `categories`, `products`; `authenticated` — `select` на
  `profiles`, `companies`, `orders`, `order_items`, `order_status_history` и полный доступ к своим строкам `cart_items`.
  Для новых таблиц в аддитивных миграциях права по умолчанию есть только у `service_role` — если таблицу должен читать клиент,
  выдайте `grant` и политику в своей миграции.
- `numeric` приходит из PostgREST числом; типы в `lib/types.ts` — `number`.

## Принятые решения

1. **Стиль shadcn**: актуальный CLI больше не предлагает пресет `new-york` при `init`, поэтому `components.json` создан вручную
   (`style: "new-york"`), компоненты добавлены через `shadcn add`. Компоненты импортируют `cn` из пакета `cn` (новый официальный пакет
   shadcn); `@/lib/utils` реэкспортирует его же.
2. **`next-themes` удалён**: тема только светлая, `components/ui/sonner.tsx` зафиксирован на `theme="light"`.
3. **`typecheck` = `next typegen && tsc --noEmit`**: глобальные `PageProps`/`LayoutProps` появляются после генерации типов маршрутов.
4. **Бренды сида**: «Альтаир», «Норд», «Вектра», «Байкал-Про», «Сокол», «Гранит». «Кратон-Про» из примера в SPEC не использован —
   похож на существующую торговую марку.
5. **Седьмой заказ сида** (`ЗП-001007`) — в статусе `new` с `exchange_status='error'` (1С ответила 503, повтора не было): на нём удобно
   показывать кнопку «Отправить в 1С повторно». Пара «503 → успешный повтор» — у заказа `ЗП-001004`.
6. **URL в сид-записях журнала** — относительные (`/api/1c/odata/standard.odata/…`), чтобы не привязываться к домену.
7. **`db:reset`** удаляет из `auth.users` только пользователей демо-домена и тех, у кого есть строка в `profiles`
   (то есть зарегистрированных через сайт). Посторонние записи auth не трогает.
8. **Регистрация**: e-mail компании = e-mail контактного лица, телефон нормализуется к `+7XXXXXXXXXX`. ИНН проверяется по длине
   (10 или 12 цифр) без контрольной суммы, дубли ИНН не запрещены — так проще показывать демо.
9. **`proxy.ts` не обрабатывает `/api/*`**: эндпоинты обмена авторизуются сами (Basic / `X-Exchange-Secret`).
10. **`/pending`** обновляется каждые 15 с: после одобрения заявки партнёр автоматически попадает в `/portal`.
11. **`resolveNextPath`**: параметр `next` принимается только для разделов, доступных роли (админу — `/admin` и `/1c`).
12. **Playwright** добавлен в devDependencies; браузер не скачивается — используется установленный Chrome (`channel: "chrome"`).
13. **`.env.local`**: в `NEXT_PUBLIC_SUPABASE_URL` был хвост `/rest/v1/` — убран (нужен адрес вида `https://<ref>.supabase.co`).
14. Добавлены служебные скрипты: `check:env`, `check:rls`, `check:exchange`.

## Проверено

- `npm run typecheck`, `npm run lint`, `npm run build` — без ошибок.
- `npm run db:reset` дважды подряд и `npm run db:seed` поверх: 5 пользователей, 6 категорий, 48 товаров, 7 заказов (24 записи истории),
  21 запись журнала обмена, 6 документов 1С, контрагент, настройки 1С, 3 обращения.
- `npm run check:rls` — 40 проверок PASS. `npm run check:exchange` — 5 проверок PASS.
- В браузере (Chrome через Playwright): демо-кнопки → `/portal`, `/admin`, `/1c`; `pending@` → `/pending`; `rejected@` видит причину;
  гость с закрытых разделов → `/login`; партнёр не открывает `/admin` и `/1c`; менеджер не открывает `/admin`; регистрация создаёт
  пользователя, компанию и профиль → `/pending`; ошибки ИНН и занятого e-mail по-русски; все маршруты SPEC §6 открываются;
  на 390 px нет горизонтальной прокрутки; консоль чистая.

## Что осталось

- Содержимое всех разделов — этапы 2A–2D (сейчас страницы-заглушки `SectionStub` / `OnecStub`).
- Реализация обмена и эндпоинтов `app/api/1c`, `app/api/exchange` — этап 2D.
- Remote `origin` не настроен: коммиты только локальные, `git push` не выполнялся.

## Известные особенности

- `next build` и `next dev` можно запускать одновременно (dev пишет в `.next/dev`).
- `lib/exchange` и `lib/auth.ts` помечены `server-only`: скрипты, которые их импортируют, запускаются через
  `tsx --conditions=react-server` (см. `check:exchange`).
- Пакет `postgres` v4: параметры-даты передавайте ISO-строкой с приведением `::timestamptz`, массивы — с `::uuid[]`.
