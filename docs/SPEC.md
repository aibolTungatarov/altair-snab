# SPEC: демо «Альтаир Снаб» — корпоративный сайт + B2B-портал + обмен с 1С

Единый источник правды для всех агентов. Если что-то в задаче агента противоречит этому файлу — прав этот файл.
Если в спецификации дыра — прими разумное решение сам, запиши его в `docs/handoff/<этап>.md` и двигайся дальше. Вопросов человеку не задавай.

## 1. Продукт

Вымышленная компания **«Альтаир Снаб»** — оптовый поставщик электроинструмента, крепежа и расходных материалов.
Сайт решает задачу заказчика: корпоративный многостраничник + закрытый портал для партнёров (дилеров).

Сквозной сценарий (обязан работать на проде без ручных правок в БД):

1. Гость изучает сайт и каталог, подаёт заявку на партнёрство (регистрация с данными компании).
2. Администратор в админке видит заявку, одобряет её, назначает скидку. В этот момент контрагент уходит в 1С.
3. Партнёр входит, видит партнёрские цены, собирает корзину, оформляет заказ.
4. Заказ уходит в 1С по HTTP (OData-формат). Запрос и ответ видны в журнале обмена.
5. Менеджер в «Эмуляторе 1С» видит заказ, берёт в работу, отгружает. 1С шлёт статус обратно на сайт.
6. Партнёр видит изменение статуса, номер документа 1С и имя менеджера в своём кабинете.
7. Отказоустойчивость: при «недоступной 1С» заказ не теряется, помечается ошибкой обмена, админ повторяет отправку кнопкой.

Язык интерфейса и контента — только русский. Валюта — константа `CURRENCY` в `lib/constants.ts` (по умолчанию `RUB`, символ `₽`; замена на `KZT`/`₸` — одна строка).
В футере и на странице входа пометка «Демонстрационный проект. Компания вымышленная».

## 2. Стек и соглашения

- **Next.js 16.x (актуальный стабильный, на 18.12.2026 это 16.5), App Router, TypeScript strict, Turbopack.**
  Особенности 16-й версии: файл `proxy.ts` вместо `middleware.ts`; `params`, `searchParams`, `cookies()`, `headers()` — асинхронные. Cache Components не включать. Перед использованием API сверяйся с актуальной документацией (в репозитории есть `AGENTS.md` от create-next-app; `node_modules/next/dist/docs` если присутствует), а не с памятью.
- **Tailwind CSS v4 + shadcn/ui** (стиль new-york, lucide-react). Шрифт: Manrope (заголовки) + Inter (текст) через `next/font/google` с subset `cyrillic`.
- **Supabase**: Postgres + Auth (email/пароль). Пакеты `@supabase/supabase-js`, `@supabase/ssr`. Клиенты строить строго по официальному гайду «Creating a Supabase client for SSR» для Next.js App Router: на сервере проверять пользователя через `supabase.auth.getClaims()`, сессию обновлять в `proxy.ts`.
- Формы: `react-hook-form` + `zod`. Мутации — Server Actions. Уведомления — `sonner`.
- Без ORM. Запросы через supabase-js. Миграции — обычные SQL-файлы, применяются скриптом через пакет `postgres` и `DATABASE_URL`.
- Пакетный менеджер: npm. Node 22+.
- Никаких внешних картинок и CDN. Изображения товаров — компонент-заглушка `ProductImage` (градиент по категории + иконка lucide). Иллюстрации — CSS/SVG.
- Деньги: `numeric` в БД, в TS — `number`, вывод только через `formatMoney()`. Даты — `formatDate()/formatDateTime()` (локаль `ru-RU`, таймзона из константы `TIMEZONE`, по умолчанию `Europe/Moscow`).
- Все тексты интерфейса — по-русски, на «вы», без канцелярита. Пустые состояния, загрузка (skeleton) и ошибки обязательны на каждом экране.
- Коммиты небольшие, сообщения на английском в стиле conventional commits.

### Переменные окружения (`.env.local`, образец в `.env.example`)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=      # sb_publishable_...  (если в проекте только старые ключи — сюда anon key)
SUPABASE_SECRET_KEY=                       # sb_secret_...       (или service_role key). Только сервер!
DATABASE_URL=                              # строка Session pooler, нужна только скриптам db:*
NEXT_PUBLIC_DEMO_MODE=true                 # показывает блок быстрых демо-входов на /login
ONEC_BASE_URL=                             # пусто = <origin текущего запроса>/api/1c
ONEC_USERNAME=exchange
ONEC_PASSWORD=                             # любой длинный случайный
EXCHANGE_WEBHOOK_SECRET=                   # любой длинный случайный (1С -> сайт)
```

`SUPABASE_SECRET_KEY` используется только в `lib/supabase/admin.ts` (файл начинается с `import 'server-only'`).

## 3. Структура репозитория и владение файлами

```
app/
  layout.tsx, globals.css, not-found.tsx, error.tsx        [общие, этап 1]
  (site)/            публичный сайт                         [этап 2A]
  (auth)/login, (auth)/register, (auth)/pending             [этап 1]
  portal/            кабинет партнёра                       [этап 2B]
  admin/             админ-панель                           [этап 2C]
  1c/                интерфейс «Эмулятор 1С»                [этап 2D]
  api/1c/[...path]/route.ts          мок OData 1С           [этап 2D]
  api/exchange/1c/...                входящие от 1С         [этап 2D]
components/
  ui/        shadcn                                         [общие]
  shared/    StatusBadge, ProductImage, JsonViewer, AutoRefresh, PageHeader, EmptyState, DataTable, Money, Logo  [общие]
  site/ portal/ admin/ onec/                                [по этапам]
lib/
  supabase/{client,server,admin,proxy}.ts                   [общие]
  auth.ts  constants.ts  format.ts  pricing.ts  types.ts  validators.ts   [общие]
  exchange/   клиент 1С, журнал, сценарии обмена            [контракт — этап 1, реализация — 2D]
  onec/       внутренности эмулятора                        [2D]
  cart/ orders/ [2B]    admin/ [2C]
db/migrations/*.sql   db/seed.ts   scripts/migrate.ts scripts/reset.ts
docs/SPEC.md  docs/handoff/*.md
proxy.ts
```

**Правило параллельной работы.** Агент этапа 2x пишет только в свои каталоги. «Общие» файлы после этапа 1 заморожены. Допускается: добавить новый файл в `components/ui` (shadcn add) или `components/shared`; добавить зависимость в `package.json`; добавить **аддитивную** миграцию `db/migrations/2xxx_<этап>_*.sql`. Каждое такое действие записывается в `docs/handoff/<этап>.md`. Менять существующие общие файлы нельзя — вместо этого опиши нужное изменение в handoff, его сделает этап 3.

## 4. Роли, доступ, маршрутизация

| Роль | Кто | Куда попадает после входа |
|---|---|---|
| гость | не авторизован | `(site)`, `/login`, `/register` |
| `partner` + компания `pending`/`rejected`/`blocked` | заявка не одобрена | `/pending` (статус заявки, причина отказа) |
| `partner` + компания `approved` | партнёр | `/portal` |
| `admin` | администратор сайта | `/admin` (также имеет доступ к `/1c`) |
| `manager` | менеджер, работает в 1С | `/1c` |

- `proxy.ts`: обновляет сессию; неавторизованного с `/portal`, `/admin`, `/1c`, `/pending` отправляет на `/login?next=...`.
- Точные проверки — в `layout.tsx` каждого раздела через хелперы из `lib/auth.ts`:
  - `getCurrentUser(): Promise<{ id, email, profile, company } | null>` (кэшировать через `React.cache`)
  - `requireRole(...roles)`, `requireApprovedPartner()` — делают `redirect()` при несоответствии
  - `homePathFor(user)` — куда вести после входа
- Каждый Server Action и Route Handler **сам** проверяет права (не полагаться на layout).
- Регистрация: Server Action через admin-клиент создаёт пользователя `auth.admin.createUser({ email, password, email_confirm: true })`, затем `companies` (status `pending`) и `profiles` (role `partner`), при ошибке откатывает созданное; затем вход по паролю и редирект на `/pending`. Писем не шлём.
- `/login`: форма + при `NEXT_PUBLIC_DEMO_MODE=true` блок «Демо-доступ» с тремя кнопками мгновенного входа (Партнёр / Администратор / Менеджер 1С).

Демо-учётки (пароль у всех `Demo-2026!`):

| E-mail | Роль | Примечание |
|---|---|---|
| `admin@altair-demo.com` | admin | Анна Соколова |
| `manager@altair-demo.com` | manager | Игорь Белов, менеджер отдела продаж |
| `partner@altair-demo.com` | partner | ООО «СтройМастер», approved, скидка 12 % |
| `pending@altair-demo.com` | partner | ИП Ковалёв Д. А., pending |
| `rejected@altair-demo.com` | partner | ООО «Вектор», rejected с причиной |

Если Supabase отклонит домен e-mail — замени домен во всех местах разом и запиши в handoff.

## 5. Модель данных

Миграция `db/migrations/0001_init.sql`. Схема ниже обязательна (имена таблиц/колонок/enum менять нельзя — на них завязаны все этапы). Индексы, триггеры `updated_at`, функции и политики допиши сам.

```sql
create extension if not exists pgcrypto;

create type user_role      as enum ('partner','admin','manager');
create type company_status as enum ('pending','approved','rejected','blocked');
create type order_status   as enum ('new','accepted','in_progress','shipped','completed','cancelled');
create type exchange_state as enum ('pending','synced','error');

-- ===== Сайт =====
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,                    -- «ООО "СтройМастер"»
  inn text not null,                     -- 10 или 12 цифр
  kpp text,
  legal_address text,
  city text,
  phone text,
  email text,
  website text,
  business_type text,                    -- «Розничный магазин», «Строительная компания», «Интернет-магазин», «Монтажная организация», «Другое»
  comment text,                          -- комментарий из заявки
  status company_status not null default 'pending',
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 50),
  reject_reason text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  onec_ref uuid,                         -- Ref_Key контрагента в 1С
  onec_code text,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'partner',
  full_name text not null,
  phone text,
  job_title text,
  company_id uuid references companies(id) on delete set null,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,                             -- имя иконки lucide
  sort int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,              -- артикул, напр. «AS-DR-1850»
  slug text not null unique,
  name text not null,
  category_id uuid not null references categories(id),
  brand text,
  description text,
  specs jsonb not null default '{}'::jsonb,   -- {"Мощность":"850 Вт", ...}
  unit text not null default 'шт',
  pack_size int not null default 1,
  base_price numeric(12,2) not null,     -- РРЦ; цена партнёра считается от неё
  stock int not null default 0,
  image_url text,
  is_active boolean not null default true,
  onec_ref uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cart_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  qty int not null check (qty > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create sequence order_number_seq start 1001;
create table orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('ЗП-' || lpad(nextval('order_number_seq')::text, 6, '0')),
  company_id uuid not null references companies(id),
  user_id uuid not null references auth.users(id),
  status order_status not null default 'new',
  exchange_status exchange_state not null default 'pending',
  exchange_error text,
  subtotal numeric(14,2) not null,       -- сумма по РРЦ
  discount_percent numeric(5,2) not null default 0,
  total numeric(14,2) not null,          -- сумма к оплате (по ценам партнёра)
  items_count int not null,
  comment text,
  delivery_address text,
  desired_date date,
  onec_ref uuid,
  onec_number text,
  manager_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id),
  line_no int not null,
  sku text not null,
  name text not null,
  unit text not null,
  qty int not null check (qty > 0),
  base_price numeric(12,2) not null,
  price numeric(12,2) not null,
  sum numeric(14,2) not null
);

create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  source text not null check (source in ('portal','1c','admin')),
  actor text,                            -- имя человека или «Обмен с 1С»
  comment text,
  created_at timestamptz not null default now()
);

create table exchange_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  direction text not null check (direction in ('outbound','inbound')),   -- outbound: сайт -> 1С
  operation text not null,               -- 'order.create' | 'counterparty.create' | 'order.status' | 'catalog.import'
  entity_type text,                      -- 'order' | 'company' | 'catalog'
  entity_id uuid,
  entity_label text,                     -- «ЗП-001012», «ООО "СтройМастер"»
  method text,
  url text,
  request_headers jsonb,                 -- секреты замаскированы
  request_body jsonb,
  response_status int,
  response_body jsonb,
  duration_ms int,
  status text not null check (status in ('pending','success','error')),
  error_message text,
  attempt int not null default 1,
  parent_id uuid references exchange_log(id),   -- для повторов: ссылка на первую попытку
  correlation_id uuid not null default gen_random_uuid()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  phone text,
  email text,
  message text,
  source text not null default 'contacts',
  is_processed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ===== «База 1С» (данные эмулятора; сайт к ним напрямую НЕ обращается, только по HTTP) =====
create table onec_settings (
  id int primary key default 1 check (id = 1),
  is_available boolean not null default true,
  latency_ms int not null default 400,
  updated_at timestamptz not null default now()
);

create sequence onec_counterparty_seq start 318;
create table onec_counterparties (
  ref_key uuid primary key default gen_random_uuid(),
  code text not null unique default ('00-' || lpad(nextval('onec_counterparty_seq')::text, 6, '0')),
  description text not null,
  inn text,
  kpp text,
  legal_address text,
  phone text,
  email text,
  external_id uuid unique,               -- companies.id
  created_at timestamptz not null default now()
);

create table onec_products (
  ref_key uuid primary key,              -- = products.onec_ref
  sku text not null unique,
  description text not null,
  unit text not null,
  price numeric(12,2) not null,
  stock int not null,
  updated_at timestamptz not null default now()
);

create sequence onec_order_seq start 4217;
create table onec_orders (
  ref_key uuid primary key default gen_random_uuid(),
  number text not null unique default ('АС00-' || lpad(nextval('onec_order_seq')::text, 6, '0')),
  date timestamptz not null default now(),
  external_id uuid not null unique,      -- orders.id (идемпотентность)
  site_number text,
  counterparty_key uuid references onec_counterparties(ref_key),
  status text not null default 'new' check (status in ('new','in_progress','shipped','completed','cancelled')),
  manager text,
  total numeric(14,2) not null,
  comment text,
  delivery_address text,
  items jsonb not null,
  updated_at timestamptz not null default now()
);
```

### Функции БД

- `app_role() returns user_role` и `app_company_id() returns uuid` — `security definer`, `stable`, читают `profiles` по `auth.uid()`.
- `create_order_from_cart(p_user uuid, p_comment text, p_delivery_address text, p_desired_date date) returns uuid` — `security definer`, **одна транзакция**: проверяет, что компания пользователя `approved`; берёт корзину (только активные товары); считает `price = round(base_price * (1 - discount_percent/100), 2)`, `sum = price * qty`; создаёт `orders`, `order_items`, запись в `order_status_history` (`new`, source `portal`); очищает корзину; возвращает `orders.id`. Пустая корзина — `raise exception`. Вызывается из Server Action через admin-клиент **после** проверки пользователя, `p_user` берётся из сессии, не из формы.

### RLS

RLS включён на **всех** таблицах.

- `categories`, `products`: `select` для `anon` и `authenticated` (товары — только `is_active`).
- `profiles`: `select` своей строки. `companies`: `select` своей компании.
- `cart_items`: `select/insert/update/delete` где `user_id = auth.uid()`.
- `orders`, `order_items`, `order_status_history`: `select` где `company_id = app_company_id()` (для дочерних — через `orders`).
- `leads`, `exchange_log`, `onec_*`: политик нет (доступ только секретным ключом).
- Все записи, кроме корзины, идут через Server Actions с admin-клиентом после проверки роли в коде. Разделы `/admin` и `/1c` читают данные admin-клиентом после `requireRole`.

### Статусы

Заказ (`orders.status`):

| Код | Подпись | Кто ставит |
|---|---|---|
| `new` | Новый | портал при создании |
| `accepted` | Принят в 1С | сайт после успешной передачи (получен номер 1С) |
| `in_progress` | В работе | менеджер в 1С → вебхук |
| `shipped` | Отгружен | менеджер в 1С → вебхук |
| `completed` | Завершён | менеджер в 1С → вебхук |
| `cancelled` | Отменён | менеджер в 1С → вебхук, либо партнёр пока статус `new`/`accepted` |

`orders.exchange_status`: `pending` «Ожидает передачи», `synced` «Передан в 1С», `error` «Ошибка обмена».
Соответствие 1С → сайт: `onec_orders.status` `new` ↔ `accepted`; остальные коды совпадают.
Заявка партнёра: `pending` «На рассмотрении», `approved` «Одобрен», `rejected` «Отклонён», `blocked` «Заблокирован».
Подписи и цвета бейджей — в `lib/constants.ts`, отображение только через `components/shared/StatusBadge`.

### Сид (`db/seed.ts`, идемпотентный; `npm run db:reset` = очистить всё, включая auth-пользователей демо, и засеять заново)

- 5 пользователей из таблицы выше, их компании с правдоподобными реквизитами (ИНН валидной длины, адреса, телефоны).
- 6 категорий: Электроинструмент, Ручной инструмент, Крепёж, Расходные материалы, Измерительный инструмент, Средства защиты.
- 48 товаров (по 8 на категорию): реалистичные русские названия, вымышленные бренды («Альтаир», «Норд», «Кратон-Про» и т. п. — не использовать реальные торговые марки), артикулы вида `AS-XX-0000`, описания 2–3 предложения, 4–6 характеристик в `specs`, цены от 90 до 48 000, остатки (у 4–5 товаров остаток 0, у нескольких мало).
- `onec_products` — копия товаров. `onec_counterparties` — для одобренной компании. `onec_settings` — одна строка.
- 7 исторических заказов ООО «СтройМастер» за последние 3 недели во всех статусах, с согласованными `onec_orders`, `order_status_history` и `exchange_log` (исходящие и входящие записи; одна пара «ошибка 503 → успешный повтор»), чтобы ни один экран не был пустым.
- 3 обращения в `leads`.

## 6. Карта страниц

### Публичный сайт `(site)` — общий header (лого, меню, «Войти», «Стать партнёром») и footer

| Маршрут | Содержание |
|---|---|
| `/` | Hero с оффером и двумя CTA; полоса цифр; категории; «Как начать работать» (4 шага: заявка → проверка → доступ к ценам → заказ уходит в 1С); преимущества для партнёров; превью кабинета (вёрстка-макет, не скриншот); популярные товары; CTA-блок |
| `/about` | О компании: история, цифры, склад и логистика, реквизиты |
| `/catalog` | Каталог: категории слева, поиск, сортировка, карточки с РРЦ; подсказка «Партнёрам — специальные цены» |
| `/catalog/[slug]` | Карточка товара: характеристики, наличие, РРЦ; для гостя — блок «Цена партнёра после регистрации»; для одобренного партнёра — кнопка «Открыть в кабинете» |
| `/partners` | Условия партнёрства, уровни скидок, FAQ, CTA на регистрацию |
| `/contacts` | Контакты, реквизиты, форма обращения → `leads` |
| `/login`, `/register`, `/pending` | вход; заявка (2 шага: компания → контактное лицо и пароль; валидация ИНН 10/12 цифр, телефон, согласие); экран статуса заявки |

### Кабинет партнёра `/portal` — sidebar + topbar с корзиной (счётчик и сумма)

| Маршрут | Содержание |
|---|---|
| `/portal` | Сводка: приветствие, скидка компании, заказы в работе, последние 5 заказов, быстрые действия |
| `/portal/catalog` | B2B-каталог: таблица (артикул, название, наличие, РРЦ, ваша цена, поле количества, «В корзину»), переключатель таблица/плитка, фильтр по категории, поиск по названию и артикулу, «только в наличии» |
| `/portal/cart` | Корзина: изменение количества, удаление, итоги (сумма по РРЦ, скидка, к оплате), предупреждение при превышении остатка; оформление: адрес доставки, желаемая дата, комментарий → «Отправить заказ» |
| `/portal/orders` | Список заказов: номер, дата, сумма, статус, статус обмена, номер 1С; фильтр по статусу |
| `/portal/orders/[id]` | Заказ: таймлайн статусов (из `order_status_history`), номер документа 1С, менеджер, позиции, итоги, «Повторить заказ», «Отменить» (пока `new`/`accepted`); автообновление раз в 5 с |
| `/portal/profile` | Данные компании и контактного лица (только чтение + смена телефона) |

### Админ-панель `/admin` — sidebar

| Маршрут | Содержание |
|---|---|
| `/admin` | Дашборд: заявок на рассмотрении, заказов сегодня/за неделю, сумма, ошибок обмена; последние события |
| `/admin/partners` | Вкладки по статусам со счётчиками; таблица; карточка заявки (sheet): реквизиты, «Одобрить» (ввод скидки %) / «Отклонить» (причина) / «Заблокировать» |
| `/admin/orders`, `/admin/orders/[id]` | Все заказы; детально + история + связанные записи журнала обмена + «Отправить в 1С повторно» |
| `/admin/products` | Товары (только чтение: цены и остатки приходят из 1С), дата последнего обновления |
| `/admin/exchange` | Журнал обмена: фильтры (направление, операция, статус), строка → панель с запросом/ответом в `JsonViewer`, длительность, попытка, «Повторить» для ошибок; автообновление |
| `/admin/leads` | Обращения с сайта, отметка «обработано» |

### Эмулятор 1С `/1c` — намеренно другой визуальный язык

Плотный «учётный» интерфейс: жёлтая шапка, серые панели, мелкий шрифт, табличные формы, панель команд сверху. Подпись «Эмулятор 1С:Предприятие — демо-контур». Логотипы и фирменную графику 1С не использовать.

| Маршрут | Содержание |
|---|---|
| `/1c` | «Заказы клиентов»: список документов (номер, дата, контрагент, сумма, статус, менеджер), новые выделены жирным; автообновление раз в 5 с |
| `/1c/orders/[ref]` | Документ: шапка, табличная часть «Товары», команды «Взять в работу», «Отгрузить», «Закрыть», «Отменить» — каждая меняет `onec_orders` и шлёт статус на сайт |
| `/1c/counterparties` | Справочник «Контрагенты» (пришедшие с сайта) |
| `/1c/products` | Справочник «Номенклатура»: цена и остаток редактируются в строке; «Смоделировать изменения» (случайно меняет 5–8 позиций); «Выгрузить цены и остатки на сайт» |
| `/1c/settings` | «Доступность базы»: переключатель (недоступна → API отвечает 503), задержка ответа, мс; памятка с адресами эндпоинтов и примером curl |

## 7. Обмен с 1С

### 7.1 Принцип

Сайт и «1С» — две системы в одном деплое, общаются **только по HTTP**. Код сайта никогда не читает и не пишет `onec_*` таблицы. Код эмулятора (`app/1c`, `app/api/1c`, `lib/onec`) никогда не пишет таблицы сайта напрямую — только через входящие эндпоинты `/api/exchange/1c/*`. Благодаря этому замена эмулятора на реальную базу = смена `ONEC_BASE_URL`, логина и пароля.

Формат повторяет стандартный OData-интерфейс 1С:Предприятие 8.3 (`/odata/standard.odata/`, JSON, имена сущностей `Catalog_*`/`Document_*`, ключ `Ref_Key`, Basic-авторизация).

### 7.2 Эмулятор 1С: `app/api/1c/[...path]/route.ts`

Один catch-all обработчик, внутри — роутер. Сегменты пути обязательно `decodeURIComponent`. Все ответы `application/json; charset=utf-8`.
Перед обработкой: (1) Basic-auth `ONEC_USERNAME:ONEC_PASSWORD`, иначе 401 с `WWW-Authenticate`; (2) `onec_settings`: искусственная задержка `latency_ms`; если `is_available=false` → 503.

| Метод и путь (от `/api/1c`) | Назначение |
|---|---|
| `GET /odata/standard.odata/` | сервисный документ: список наборов сущностей |
| `GET /odata/standard.odata/Catalog_Номенклатура` | товары; поддержать `$top`, `$skip`, `$filter=Артикул eq '...'` |
| `GET /odata/standard.odata/Catalog_Контрагенты` | контрагенты |
| `POST /odata/standard.odata/Catalog_Контрагенты` | создать контрагента (идемпотентно по `ВнешнийИдентификатор`) → 201 |
| `GET /odata/standard.odata/Document_ЗаказКлиента` | список заказов |
| `GET /odata/standard.odata/Document_ЗаказКлиента(guid'<ref>')` | один заказ |
| `POST /odata/standard.odata/Document_ЗаказКлиента` | создать заказ (идемпотентно по `ВнешнийИдентификатор`: повтор возвращает существующий документ, 200) → 201 |
| `GET /hs/exchange/ping` | проверка связи: `{ "status": "ok", "База": "УТ демо", "Версия": "11.5" }` |

Тело `POST Document_ЗаказКлиента`:

```json
{
  "Date": "2026-12-19T09:15:00",
  "ВнешнийИдентификатор": "5b0c…-uuid заказа на сайте",
  "НомерНаСайте": "ЗП-001012",
  "Контрагент_Key": "uuid контрагента в 1С",
  "СуммаДокумента": 184500.00,
  "Валюта": "RUB",
  "АдресДоставки": "г. Казань, ул. Техническая, 21",
  "ЖелаемаяДатаОтгрузки": "2026-12-22",
  "Комментарий": "Позвонить за час до доставки",
  "Товары": [
    { "LineNumber": 1, "Номенклатура_Key": "uuid", "Артикул": "AS-DR-1850", "Наименование": "Дрель ударная Альтаир ДУ-850", "ЕдиницаИзмерения": "шт", "Количество": 10, "Цена": 5400.00, "Сумма": 54000.00 }
  ]
}
```

Ответ 201:

```json
{
  "odata.metadata": "https://<host>/api/1c/odata/standard.odata/$metadata#Document_ЗаказКлиента/@Element",
  "Ref_Key": "uuid документа",
  "Number": "АС00-004231",
  "Date": "2026-12-19T09:15:02",
  "Posted": false,
  "Статус": "Новый",
  "Менеджер": null,
  "ВнешнийИдентификатор": "…", "Контрагент_Key": "…", "СуммаДокумента": 184500.00
}
```

Тело `POST Catalog_Контрагенты`: `{ "Description", "ИНН", "КПП", "ЮридическийАдрес", "Телефон", "Email", "ВнешнийИдентификатор" }` → `{ "Ref_Key", "Code", "Description", … }`.

Ошибки — в формате 1С:
`{ "odata.error": { "code": "503", "message": { "lang": "ru", "value": "База 1С недоступна: выполняется регламентное обновление" } } }`.
Коды: 400 (валидация: нет контрагента, пустые `Товары`, несходящаяся сумма), 401, 404, 503.

### 7.3 Входящие на сайт (1С → сайт): `app/api/exchange/1c/*`

Авторизация: заголовок `X-Exchange-Secret: <EXCHANGE_WEBHOOK_SECRET>`, иначе 401. Каждый вызов пишется в `exchange_log` с `direction='inbound'` (включая отклонённые по валидации).

- `POST /api/exchange/1c/order-status` — тело `{ "ВнешнийИдентификатор", "Ref_Key", "Number", "Статус": "in_progress|shipped|completed|cancelled", "Менеджер", "Комментарий" }`. Обновляет `orders.status`, `manager_name`, добавляет строку в `order_status_history` (source `1c`, actor = менеджер). Повтор того же статуса — 200 без дубля в истории. Вызывает `revalidatePath` для страниц заказа.
- `POST /api/exchange/1c/catalog` — тело `{ "Товары": [{ "Ref_Key", "Артикул", "Цена", "Остаток" }] }`. Обновляет `products.base_price`, `stock`, `updated_at` по `onec_ref`. Ответ `{ "Обновлено": n, "НеНайдено": [...] }`.

### 7.4 Клиент и сценарии на стороне сайта: `lib/exchange/`

Контракт (сигнатуры заморожены на этапе 1, там же — заглушки; реализация — этап 2D):

```ts
// lib/exchange/index.ts  ('server-only')
export type ExchangeResult = { ok: boolean; logId: string | null; error?: string };

/** Передать заказ в 1С. Никогда не бросает исключений. */
export async function sendOrderToOneC(orderId: string): Promise<ExchangeResult>;
/** Создать/обновить контрагента в 1С для компании. Никогда не бросает. */
export async function syncCompanyToOneC(companyId: string): Promise<ExchangeResult>;
/** Повторить операцию из журнала (только status='error'). Создаёт новую запись с parent_id и attempt+1. */
export async function retryExchange(logId: string): Promise<ExchangeResult>;
```

Заглушка этапа 1: пишет в `exchange_log` запись `status='pending'` с понятным `error_message='Обмен ещё не подключён'` и возвращает `{ ok: false, logId, error }`. Вызывающий код обязан корректно жить с `ok: false`.

Реализация (2D):

- `lib/exchange/client.ts` — `onecFetch(path, init)`: базовый URL из `ONEC_BASE_URL`, а если пусто — `https://<host из headers()>/api/1c` (на localhost — `http`); Basic-auth; таймаут 8 с через `AbortSignal.timeout`; замер длительности; возвращает `{ status, body, durationMs, error }` без исключений.
- `lib/exchange/log.ts` — `writeLog(entry)`; маскирует `Authorization` и секреты (`Basic ***`).
- `sendOrderToOneC`: загрузить заказ, позиции, компанию → если у компании нет `onec_ref`, сначала `syncCompanyToOneC` → собрать тело → `POST Document_ЗаказКлиента` с заголовком `Idempotency-Key: <order.id>` → записать журнал → при 200/201: `orders.onec_ref`, `onec_number`, `exchange_status='synced'`, `exchange_error=null`, `status='accepted'` (если был `new`) + история (source `1c`, actor «Обмен с 1С», комментарий «Документ АС00-… создан»); при ошибке: `exchange_status='error'`, `exchange_error=<человекочитаемо>`.
- `syncCompanyToOneC`: `POST Catalog_Контрагенты` → `companies.onec_ref`, `onec_code` + журнал.
- `retryExchange`: по `operation` и `entity_id` исходной записи вызывает соответствующий сценарий с увеличенным `attempt` и `parent_id`.

Точки вызова: оформление заказа (2B) вызывает `sendOrderToOneC` сразу после `create_order_from_cart` и ждёт результат (до 8 с), показывая итог пользователю; одобрение партнёра (2C) вызывает `syncCompanyToOneC`; кнопки «Повторить» (2C) — `retryExchange` / `sendOrderToOneC`.

### 7.5 Действия менеджера в эмуляторе

Server Action в `app/1c`: меняет `onec_orders` (статус, менеджер = `full_name` текущего пользователя) → `fetch` на `<origin>/api/exchange/1c/order-status` с секретом → показывает результат (тост «Статус передан на сайт» или ошибка). Аналогично «Выгрузить цены и остатки» → `/api/exchange/1c/catalog`.

## 8. Дизайн

- Публичный сайт и кабинет: современный B2B, много воздуха, чёткая сетка. Основной цвет — глубокий синий (`#0F2A4A` зона), акцент — оранжевый (`#F97316` зона), нейтральные серые, фон `#F7F8FA`. Скругления 10–12 px, тонкие границы вместо теней. Токены — CSS-переменные в `globals.css` (тема shadcn). Только светлая тема.
- Админка: нейтральная, плотнее, sidebar слева.
- Эмулятор 1С: см. раздел 6; отдельный layout, свои переменные цвета (жёлтая шапка `#FFE680` зона, панели `#F2F2F2`, шрифт 13 px).
- Адаптив: публичный сайт и кабинет обязаны хорошо выглядеть на 390 px; админка и 1С — от 1024 px (на мобильном допускается горизонтальная прокрутка таблиц).
- Каждая страница имеет `metadata.title` вида «Каталог — Альтаир Снаб».

## 9. Скрипты npm

`dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `db:migrate` (применяет новые файлы из `db/migrations` по порядку, ведёт таблицу `_migrations`), `db:seed`, `db:reset`.

## 10. Определение готовности для любого этапа

1. `npm run typecheck`, `npm run lint`, `npm run build` — без ошибок.
2. Свои экраны проверены вручную в браузере (или через Playwright MCP, если доступен) под нужной ролью с сид-данными; консоль браузера чистая.
3. Нет `TODO`, заглушек «Lorem ipsum», английских строк в интерфейсе, закомментированного кода.
4. Написан `docs/handoff/<этап>.md`: что сделано, принятые решения, что добавлено в общие файлы/зависимости/миграции, что осталось и известные проблемы.
5. Всё закоммичено в свою ветку.

## 11. Модели для этапов

Агентов запускает человек в Claude Code. Модель выбирается по таблице. Приоритет показывает, каким этапам отдавать лимит Fable в первую очередь.

| Этап | Модель | Приоритет Fable | Почему |
|---|---|---|---|
| 1. Фундамент | `claude-fable-5-2` | 1 | Схема, RLS, вход и контракт обмена замораживаются, на них строятся все 4 ветки волны |
| 3. Сборка и полировка | `claude-fable-5-2` | 2 | Слияние веток, сквозной сценарий, отладка стыков |
| 2D. Обмен и эмулятор 1С | `claude-fable-5-2` | 3 | Идемпотентность, повторы, вызовы по HTTP, вебхуки |
| 2A. Публичный сайт | `claude-opus-5-5` | — | Вёрстка по готовой спецификации |
| 2B. Кабинет партнёра | `claude-opus-5-5` | — | CRUD и формы по готовой спецификации |
| 2C. Админ-панель | `claude-opus-5-5` | — | CRUD и таблицы по готовой спецификации |
| 4. Выпуск и материалы | `claude-opus-5-5` | — | Скриншоты, видео, тексты |

Правила:

- Запуск: `claude --model claude-fable-5-2` или `claude --model claude-opus-5-5`. Промпты от модели не зависят.
- Если лимит Fable кончился **до старта** этапа — запускай этап на `claude-opus-5-5`, ничего в промпте не меняя.
- Если лимит Fable кончился **посреди этапа** — в той же сессии выполни `/model claude-opus-5-5` и напиши «продолжай с того места, где остановился». Контекст сессии сохраняется, начинать заново не нужно.
- Если лимита Fable хватает не на все три этапа — тратить его в порядке приоритета: сначала этап 1, затем 3, затем 2D.
- Агент на любой модели работает по этой спецификации одинаково; модель не влияет на критерии приёмки.
