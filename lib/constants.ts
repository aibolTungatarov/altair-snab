import type {
  CompanyStatus,
  ExchangeLogStatus,
  ExchangeState,
  OnecOrderStatus,
  OrderStatus,
  UserRole,
} from "@/lib/types";

/* ===== Общие настройки ===== */

export const SITE_NAME = "Альтаир Снаб";
export const SITE_DESCRIPTION =
  "Оптовые поставки электроинструмента, крепежа и расходных материалов. Личный кабинет партнёра с ценами, заказами и обменом с 1С.";
export const DEMO_NOTICE = "Демонстрационный проект. Компания вымышленная";

/** Валюта проекта. Замена на KZT / ₸ — правка одной этой строки. */
export const CURRENCY: { code: string; symbol: string } = { code: "RUB", symbol: "₽" };
export const LOCALE = "ru-RU";
export const TIMEZONE = "Europe/Moscow";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const MAX_DISCOUNT_PERCENT = 50;

/* ===== Реквизиты вымышленной компании ===== */

export const COMPANY_INFO = {
  shortName: "Альтаир Снаб",
  legalName: "ООО «Альтаир Снаб»",
  inn: "1655418327",
  kpp: "165501001",
  ogrn: "1191690042718",
  legalAddress: "420021, Республика Татарстан, г. Казань, ул. Техническая, д. 21, офис 304",
  warehouseAddress: "г. Казань, ул. Складская, д. 8, корпус 2",
  phone: "+7 (843) 200-45-45",
  phoneHref: "tel:+78432004545",
  email: "opt@altair-demo.com",
  workHours: "Пн–Пт с 9:00 до 18:00",
  bank: "ПАО «Волжский Кредит», г. Казань",
  bik: "049205712",
  account: "40702810462000031845",
  corrAccount: "30101810600000000712",
} as const;

/* ===== Роли ===== */

export const ROLE_LABELS: Record<UserRole, string> = {
  partner: "Партнёр",
  admin: "Администратор",
  manager: "Менеджер 1С",
};

/* ===== Статусы ===== */

export type BadgeTone = "neutral" | "info" | "warning" | "success" | "danger" | "brand";

export type StatusMeta = { label: string; tone: BadgeTone; description?: string };

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "accepted",
  "in_progress",
  "shipped",
  "completed",
  "cancelled",
];

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  new: { label: "Новый", tone: "info", description: "Заказ создан в кабинете" },
  accepted: { label: "Принят в 1С", tone: "brand", description: "Документ создан в учётной системе" },
  in_progress: { label: "В работе", tone: "warning", description: "Менеджер собирает заказ" },
  shipped: { label: "Отгружен", tone: "info", description: "Заказ передан в доставку" },
  completed: { label: "Завершён", tone: "success", description: "Заказ выполнен" },
  cancelled: { label: "Отменён", tone: "neutral", description: "Заказ отменён" },
};

/** Статусы, в которых партнёр может отменить заказ сам. */
export const ORDER_CANCELLABLE_STATUSES: OrderStatus[] = ["new", "accepted"];
/** Статусы «в работе» для сводок. */
export const ORDER_ACTIVE_STATUSES: OrderStatus[] = ["new", "accepted", "in_progress", "shipped"];

export const EXCHANGE_STATE_META: Record<ExchangeState, StatusMeta> = {
  pending: { label: "Ожидает передачи", tone: "warning" },
  synced: { label: "Передан в 1С", tone: "success" },
  error: { label: "Ошибка обмена", tone: "danger" },
};

export const COMPANY_STATUSES: CompanyStatus[] = ["pending", "approved", "rejected", "blocked"];

export const COMPANY_STATUS_META: Record<CompanyStatus, StatusMeta> = {
  pending: { label: "На рассмотрении", tone: "warning" },
  approved: { label: "Одобрен", tone: "success" },
  rejected: { label: "Отклонён", tone: "danger" },
  blocked: { label: "Заблокирован", tone: "neutral" },
};

export const EXCHANGE_LOG_STATUS_META: Record<ExchangeLogStatus, StatusMeta> = {
  pending: { label: "В очереди", tone: "warning" },
  success: { label: "Успешно", tone: "success" },
  error: { label: "Ошибка", tone: "danger" },
};

export const ONEC_ORDER_STATUSES: OnecOrderStatus[] = [
  "new",
  "in_progress",
  "shipped",
  "completed",
  "cancelled",
];

export const ONEC_ORDER_STATUS_META: Record<OnecOrderStatus, StatusMeta> = {
  new: { label: "Новый", tone: "info" },
  in_progress: { label: "В работе", tone: "warning" },
  shipped: { label: "Отгружен", tone: "info" },
  completed: { label: "Закрыт", tone: "success" },
  cancelled: { label: "Отменён", tone: "neutral" },
};

/** Соответствие статусов 1С → сайт (SPEC §5): `new` в 1С = `accepted` на сайте. */
export const ONEC_TO_SITE_STATUS: Record<OnecOrderStatus, OrderStatus> = {
  new: "accepted",
  in_progress: "in_progress",
  shipped: "shipped",
  completed: "completed",
  cancelled: "cancelled",
};

/* ===== Обмен ===== */

export const EXCHANGE_OPERATIONS = [
  "order.create",
  "counterparty.create",
  "order.status",
  "catalog.import",
] as const;
export type ExchangeOperation = (typeof EXCHANGE_OPERATIONS)[number];

export const EXCHANGE_OPERATION_LABELS: Record<ExchangeOperation, string> = {
  "order.create": "Передача заказа",
  "counterparty.create": "Создание контрагента",
  "order.status": "Статус заказа",
  "catalog.import": "Цены и остатки",
};

export const EXCHANGE_DIRECTION_LABELS: Record<"outbound" | "inbound", string> = {
  outbound: "Сайт → 1С",
  inbound: "1С → сайт",
};

export const EXCHANGE_SOURCE_LABELS: Record<"portal" | "1c" | "admin", string> = {
  portal: "Кабинет",
  "1c": "1С",
  admin: "Админ-панель",
};

export const EXCHANGE_ACTOR = "Обмен с 1С";
export const EXCHANGE_STUB_MESSAGE = "Обмен ещё не подключён";
export const EXCHANGE_TIMEOUT_MS = 8000;
export const AUTO_REFRESH_MS = 5000;

/* ===== Справочники форм ===== */

export const BUSINESS_TYPES = [
  "Розничный магазин",
  "Строительная компания",
  "Интернет-магазин",
  "Монтажная организация",
  "Другое",
] as const;

/* ===== Демо-доступ ===== */

export const DEMO_EMAIL_DOMAIN = "altair-demo.com";
export const DEMO_PASSWORD = "Demo-2026!";

export const DEMO_ACCOUNTS = {
  partner: { email: `partner@${DEMO_EMAIL_DOMAIN}`, label: "Партнёр", hint: "ООО «СтройМастер», скидка 12 %" },
  admin: { email: `admin@${DEMO_EMAIL_DOMAIN}`, label: "Администратор", hint: "Заявки, заказы, журнал обмена" },
  manager: { email: `manager@${DEMO_EMAIL_DOMAIN}`, label: "Менеджер 1С", hint: "Эмулятор учётной системы" },
} as const;
export type DemoAccountKey = keyof typeof DEMO_ACCOUNTS;

/* ===== Навигация (иконки — имена lucide, сопоставляются в компонентах оболочек) ===== */

export type NavItem = { href: string; label: string; icon?: string; exact?: boolean };

export const SITE_NAV: NavItem[] = [
  { href: "/catalog", label: "Каталог" },
  { href: "/partners", label: "Партнёрам" },
  { href: "/about", label: "О компании" },
  { href: "/contacts", label: "Контакты" },
];

export const PORTAL_NAV: NavItem[] = [
  { href: "/portal", label: "Сводка", icon: "LayoutDashboard", exact: true },
  { href: "/portal/catalog", label: "Каталог", icon: "Package" },
  { href: "/portal/cart", label: "Корзина", icon: "ShoppingCart" },
  { href: "/portal/orders", label: "Заказы", icon: "ClipboardList" },
  { href: "/portal/profile", label: "Профиль", icon: "Building2" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Дашборд", icon: "LayoutDashboard", exact: true },
  { href: "/admin/partners", label: "Партнёры", icon: "Users" },
  { href: "/admin/orders", label: "Заказы", icon: "ClipboardList" },
  { href: "/admin/products", label: "Товары", icon: "Package" },
  { href: "/admin/exchange", label: "Журнал обмена", icon: "ArrowLeftRight" },
  { href: "/admin/leads", label: "Обращения", icon: "MessageSquare" },
];

export const ONEC_NAV: NavItem[] = [
  { href: "/1c", label: "Заказы клиентов", exact: true },
  { href: "/1c/counterparties", label: "Контрагенты" },
  { href: "/1c/products", label: "Номенклатура" },
  { href: "/1c/settings", label: "Доступность базы" },
];

/** Разделы, закрытые для гостя (proxy.ts отправляет на /login?next=...). */
export const PROTECTED_PREFIXES = ["/portal", "/admin", "/1c", "/pending"] as const;
