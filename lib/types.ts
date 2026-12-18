/* Типы строк БД (SPEC §5). numeric приходит из PostgREST числом. */

export type UserRole = "partner" | "admin" | "manager";
export type CompanyStatus = "pending" | "approved" | "rejected" | "blocked";
export type OrderStatus = "new" | "accepted" | "in_progress" | "shipped" | "completed" | "cancelled";
export type ExchangeState = "pending" | "synced" | "error";
export type ExchangeLogStatus = "pending" | "success" | "error";
export type ExchangeDirection = "outbound" | "inbound";
export type OrderHistorySource = "portal" | "1c" | "admin";
export type OnecOrderStatus = "new" | "in_progress" | "shipped" | "completed" | "cancelled";

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Company = {
  id: string;
  name: string;
  inn: string;
  kpp: string | null;
  legal_address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  business_type: string | null;
  comment: string | null;
  status: CompanyStatus;
  discount_percent: number;
  reject_reason: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  onec_ref: string | null;
  onec_code: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  job_title: string | null;
  company_id: string | null;
  created_at: string;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sort: number;
};

export type ProductSpecs = Record<string, string>;

export type Product = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  category_id: string;
  brand: string | null;
  description: string | null;
  specs: ProductSpecs;
  unit: string;
  pack_size: number;
  base_price: number;
  stock: number;
  image_url: string | null;
  is_active: boolean;
  onec_ref: string;
  created_at: string;
  updated_at: string;
};

export type ProductWithCategory = Product & { category: Pick<Category, "id" | "slug" | "name" | "icon"> | null };

export type CartItem = {
  user_id: string;
  product_id: string;
  qty: number;
  updated_at: string;
};

export type Order = {
  id: string;
  number: string;
  company_id: string;
  user_id: string;
  status: OrderStatus;
  exchange_status: ExchangeState;
  exchange_error: string | null;
  subtotal: number;
  discount_percent: number;
  total: number;
  items_count: number;
  comment: string | null;
  delivery_address: string | null;
  desired_date: string | null;
  onec_ref: string | null;
  onec_number: string | null;
  manager_name: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  line_no: number;
  sku: string;
  name: string;
  unit: string;
  qty: number;
  base_price: number;
  price: number;
  sum: number;
};

export type OrderStatusHistory = {
  id: string;
  order_id: string;
  status: OrderStatus;
  source: OrderHistorySource;
  actor: string | null;
  comment: string | null;
  created_at: string;
};

export type ExchangeLog = {
  id: string;
  created_at: string;
  direction: ExchangeDirection;
  operation: string;
  entity_type: string | null;
  entity_id: string | null;
  entity_label: string | null;
  method: string | null;
  url: string | null;
  request_headers: Json | null;
  request_body: Json | null;
  response_status: number | null;
  response_body: Json | null;
  duration_ms: number | null;
  status: ExchangeLogStatus;
  error_message: string | null;
  attempt: number;
  parent_id: string | null;
  correlation_id: string;
};

export type Lead = {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  message: string | null;
  source: string;
  is_processed: boolean;
  created_at: string;
};

/* ===== «База 1С» — только для кода эмулятора (app/1c, app/api/1c, lib/onec) ===== */

export type OnecSettings = {
  id: number;
  is_available: boolean;
  latency_ms: number;
  updated_at: string;
};

export type OnecCounterparty = {
  ref_key: string;
  code: string;
  description: string;
  inn: string | null;
  kpp: string | null;
  legal_address: string | null;
  phone: string | null;
  email: string | null;
  external_id: string | null;
  created_at: string;
};

export type OnecProduct = {
  ref_key: string;
  sku: string;
  description: string;
  unit: string;
  price: number;
  stock: number;
  updated_at: string;
};

export type OnecOrderItem = {
  LineNumber: number;
  Номенклатура_Key: string;
  Артикул: string;
  Наименование: string;
  ЕдиницаИзмерения: string;
  Количество: number;
  Цена: number;
  Сумма: number;
};

export type OnecOrder = {
  ref_key: string;
  number: string;
  date: string;
  external_id: string;
  site_number: string | null;
  counterparty_key: string | null;
  status: OnecOrderStatus;
  manager: string | null;
  total: number;
  comment: string | null;
  delivery_address: string | null;
  items: OnecOrderItem[];
  updated_at: string;
};

/* ===== Сессия ===== */

export type CurrentUser = {
  id: string;
  email: string;
  profile: Profile;
  company: Company | null;
};

/** Результат Server Action для форм: либо успех, либо понятная ошибка по-русски. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
