-- 0001_init: схема «Альтаир Снаб» (SPEC §5).
-- Таблицы сайта, «база 1С» эмулятора, индексы, триггеры updated_at, функции и RLS.

create extension if not exists pgcrypto;

create type user_role      as enum ('partner','admin','manager');
create type company_status as enum ('pending','approved','rejected','blocked');
create type order_status   as enum ('new','accepted','in_progress','shipped','completed','cancelled');
create type exchange_state as enum ('pending','synced','error');

-- ===== Сайт =====
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  inn text not null,
  kpp text,
  legal_address text,
  city text,
  phone text,
  email text,
  website text,
  business_type text,
  comment text,
  status company_status not null default 'pending',
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 50),
  reject_reason text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  onec_ref uuid,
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
  icon text,
  sort int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  name text not null,
  category_id uuid not null references categories(id),
  brand text,
  description text,
  specs jsonb not null default '{}'::jsonb,
  unit text not null default 'шт',
  pack_size int not null default 1,
  base_price numeric(12,2) not null,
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
  subtotal numeric(14,2) not null,
  discount_percent numeric(5,2) not null default 0,
  total numeric(14,2) not null,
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
  actor text,
  comment text,
  created_at timestamptz not null default now()
);

create table exchange_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  direction text not null check (direction in ('outbound','inbound')),
  operation text not null,
  entity_type text,
  entity_id uuid,
  entity_label text,
  method text,
  url text,
  request_headers jsonb,
  request_body jsonb,
  response_status int,
  response_body jsonb,
  duration_ms int,
  status text not null check (status in ('pending','success','error')),
  error_message text,
  attempt int not null default 1,
  parent_id uuid references exchange_log(id),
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
  external_id uuid unique,
  created_at timestamptz not null default now()
);

create table onec_products (
  ref_key uuid primary key,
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
  external_id uuid not null unique,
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

-- ===== Индексы =====
create index companies_status_idx        on companies (status, created_at desc);
create index companies_inn_idx           on companies (inn);
create index profiles_company_idx        on profiles (company_id);
create index profiles_role_idx           on profiles (role);
create index categories_sort_idx         on categories (sort);
create index products_category_idx       on products (category_id) where is_active;
create index products_name_idx           on products (lower(name));
create index products_updated_idx        on products (updated_at desc);
create index cart_items_user_idx         on cart_items (user_id);
create index orders_company_idx          on orders (company_id, created_at desc);
create index orders_user_idx             on orders (user_id);
create index orders_status_idx           on orders (status, created_at desc);
create index orders_exchange_idx         on orders (exchange_status);
create index orders_created_idx          on orders (created_at desc);
create index order_items_order_idx       on order_items (order_id, line_no);
create index order_history_order_idx     on order_status_history (order_id, created_at);
create index exchange_log_created_idx    on exchange_log (created_at desc);
create index exchange_log_entity_idx     on exchange_log (entity_type, entity_id, created_at desc);
create index exchange_log_status_idx     on exchange_log (status, created_at desc);
create index exchange_log_operation_idx  on exchange_log (operation, created_at desc);
create index exchange_log_parent_idx     on exchange_log (parent_id);
create index exchange_log_corr_idx       on exchange_log (correlation_id);
create index leads_created_idx           on leads (is_processed, created_at desc);
create index onec_orders_date_idx        on onec_orders (date desc);
create index onec_orders_counterparty_idx on onec_orders (counterparty_key);
create index onec_orders_status_idx      on onec_orders (status);

-- ===== Триггеры updated_at =====
create function set_updated_at() returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_set_updated_at      before update on products      for each row execute function set_updated_at();
create trigger cart_items_set_updated_at    before update on cart_items    for each row execute function set_updated_at();
create trigger orders_set_updated_at        before update on orders        for each row execute function set_updated_at();
create trigger onec_settings_set_updated_at before update on onec_settings for each row execute function set_updated_at();
create trigger onec_products_set_updated_at before update on onec_products for each row execute function set_updated_at();
create trigger onec_orders_set_updated_at   before update on onec_orders   for each row execute function set_updated_at();

-- ===== Функции =====
create function app_role() returns user_role
language sql stable security definer
set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

create function app_company_id() returns uuid
language sql stable security definer
set search_path = public
as $$
  select company_id from profiles where id = auth.uid();
$$;

-- Оформление заказа из корзины одной транзакцией.
-- Вызывается из Server Action через admin-клиент ПОСЛЕ проверки пользователя; p_user берётся из сессии.
create function create_order_from_cart(
  p_user uuid,
  p_comment text,
  p_delivery_address text,
  p_desired_date date
) returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_company  companies%rowtype;
  v_order_id uuid;
  v_actor    text;
  v_subtotal numeric(14,2);
  v_total    numeric(14,2);
  v_count    int;
begin
  select c.* into v_company
  from profiles p
  join companies c on c.id = p.company_id
  where p.id = p_user;

  if not found then
    raise exception 'Компания пользователя не найдена' using errcode = 'P0001';
  end if;

  if v_company.status <> 'approved' then
    raise exception 'Компания не одобрена: оформление заказов недоступно' using errcode = 'P0001';
  end if;

  select full_name into v_actor from profiles where id = p_user;

  -- Блокируем строки корзины, чтобы параллельная отправка не создала второй заказ.
  perform 1 from cart_items where user_id = p_user for update;

  select
    count(*),
    coalesce(sum(round(pr.base_price * ci.qty, 2)), 0),
    coalesce(sum(round(pr.base_price * (1 - v_company.discount_percent / 100), 2) * ci.qty), 0)
  into v_count, v_subtotal, v_total
  from cart_items ci
  join products pr on pr.id = ci.product_id and pr.is_active
  where ci.user_id = p_user;

  if v_count = 0 then
    raise exception 'Корзина пуста' using errcode = 'P0001';
  end if;

  insert into orders (
    company_id, user_id, status, exchange_status,
    subtotal, discount_percent, total, items_count,
    comment, delivery_address, desired_date
  ) values (
    v_company.id, p_user, 'new', 'pending',
    v_subtotal, v_company.discount_percent, v_total, v_count,
    nullif(btrim(p_comment), ''), nullif(btrim(p_delivery_address), ''), p_desired_date
  )
  returning id into v_order_id;

  insert into order_items (order_id, product_id, line_no, sku, name, unit, qty, base_price, price, sum)
  select
    v_order_id,
    pr.id,
    row_number() over (order by pr.name, pr.sku),
    pr.sku,
    pr.name,
    pr.unit,
    ci.qty,
    pr.base_price,
    round(pr.base_price * (1 - v_company.discount_percent / 100), 2),
    round(pr.base_price * (1 - v_company.discount_percent / 100), 2) * ci.qty
  from cart_items ci
  join products pr on pr.id = ci.product_id and pr.is_active
  where ci.user_id = p_user;

  insert into order_status_history (order_id, status, source, actor, comment)
  values (v_order_id, 'new', 'portal', v_actor, 'Заказ оформлен в кабинете');

  delete from cart_items where user_id = p_user;

  return v_order_id;
end;
$$;

-- ===== Права =====
-- Явные права: не зависим от настроек «Data API» проекта Supabase.
grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on categories, products to anon, authenticated;
grant select on profiles, companies, orders, order_items, order_status_history to authenticated;
grant select, insert, update, delete on cart_items to authenticated;

revoke all on function app_role()       from public, anon;
revoke all on function app_company_id() from public, anon;
grant execute on function app_role()       to authenticated, service_role;
grant execute on function app_company_id() to authenticated, service_role;

revoke all on function create_order_from_cart(uuid, text, text, date) from public, anon, authenticated;
grant execute on function create_order_from_cart(uuid, text, text, date) to service_role;

-- Новые таблицы аддитивных миграций по умолчанию доступны только секретному ключу.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- ===== RLS =====
alter table companies            enable row level security;
alter table profiles             enable row level security;
alter table categories           enable row level security;
alter table products             enable row level security;
alter table cart_items           enable row level security;
alter table orders               enable row level security;
alter table order_items          enable row level security;
alter table order_status_history enable row level security;
alter table exchange_log         enable row level security;
alter table leads                enable row level security;
alter table onec_settings        enable row level security;
alter table onec_counterparties  enable row level security;
alter table onec_products        enable row level security;
alter table onec_orders          enable row level security;

create policy categories_select_all on categories
  for select to anon, authenticated using (true);

create policy products_select_active on products
  for select to anon, authenticated using (is_active);

create policy profiles_select_own on profiles
  for select to authenticated using (id = (select auth.uid()));

create policy companies_select_own on companies
  for select to authenticated using (id = (select app_company_id()));

create policy cart_items_select_own on cart_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy cart_items_insert_own on cart_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy cart_items_update_own on cart_items
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy cart_items_delete_own on cart_items
  for delete to authenticated using (user_id = (select auth.uid()));

create policy orders_select_company on orders
  for select to authenticated using (company_id = (select app_company_id()));

create policy order_items_select_company on order_items
  for select to authenticated using (
    exists (select 1 from orders o where o.id = order_items.order_id and o.company_id = (select app_company_id()))
  );

create policy order_history_select_company on order_status_history
  for select to authenticated using (
    exists (select 1 from orders o where o.id = order_status_history.order_id and o.company_id = (select app_company_id()))
  );

-- leads, exchange_log, onec_*: политик нет — доступ только секретным ключом.
