import { CURRENCY, LOCALE, TIMEZONE } from "@/lib/constants";

const NBSP = "\u00A0";

function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  // Дата без времени («2026-12-22») трактуется как полдень UTC, чтобы не уехать на соседний день.
  const d =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00Z`)
      : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 184500 → «184 500 ₽», 5400.5 → «5 400,50 ₽». */
export function formatMoney(
  value: number | string | null | undefined,
  options: { withSymbol?: boolean; alwaysDecimals?: boolean } = {},
): string {
  const { withSymbol = true, alwaysDecimals = false } = options;
  const n = toNumber(value);
  const hasFraction = Math.round(n * 100) % 100 !== 0;
  const digits = alwaysDecimals || hasFraction ? 2 : 0;
  const text = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
  return withSymbol ? `${text}${NBSP}${CURRENCY.symbol}` : text;
}

export function formatNumber(value: number | string | null | undefined, fractionDigits = 0): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(toNumber(value));
}

/** 12 → «12 %», 7.5 → «7,5 %». */
export function formatPercent(value: number | string | null | undefined): string {
  const n = toNumber(value);
  const text = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(n);
  return `${text}${NBSP}%`;
}

/** «19.12.2026» */
export function formatDate(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(d);
}

/** «19 декабря 2026» */
export function formatDateLong(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  })
    .format(d)
    .replace(/\s*г\.$/, "");
}

/** «19.12.2026, 09:15» */
export function formatDateTime(
  value: string | number | Date | null | undefined,
  options: { withSeconds?: boolean } = {},
): string {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: options.withSeconds ? "2-digit" : undefined,
    timeZone: TIMEZONE,
  }).format(d);
}

/** «09:15» */
export function formatTime(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: TIMEZONE }).format(d);
}

/** Склонение: pluralize(5, ["товар", "товара", "товаров"]) → «товаров». */
export function pluralize(count: number, forms: [string, string, string]): string {
  const n = Math.abs(Math.trunc(count)) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

/** «5 товаров» */
export function formatCount(count: number, forms: [string, string, string]): string {
  return `${formatNumber(count)}${NBSP}${pluralize(count, forms)}`;
}

/** «120 шт» */
export function formatQty(qty: number | string | null | undefined, unit = "шт"): string {
  return `${formatNumber(qty)}${NBSP}${unit}`;
}

/** Нормализует телефон к виду +7XXXXXXXXXX; возвращает null, если это не российский/казахстанский номер. */
export function normalizePhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))) return `+7${digits.slice(1)}`;
  if (digits.length === 10) return `+7${digits}`;
  return null;
}

/** «+7 (843) 200-45-45»; если номер не распознан — возвращает как есть. */
export function formatPhone(value: string | null | undefined): string {
  if (!value) return "—";
  const normalized = normalizePhone(value);
  if (!normalized) return value;
  const d = normalized.slice(2);
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
}

/** Длительность запроса обмена: 420 → «420 мс», 2350 → «2,35 с». */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "—";
  if (ms < 1000) return `${ms}${NBSP}мс`;
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(ms / 1000)}${NBSP}с`;
}

/** Дата для 1С/OData без часового пояса: «2026-12-19T09:15:00» (в таймзоне проекта). */
export function formatOneCDate(value: string | number | Date = new Date()): string {
  const d = toDate(value) ?? new Date();
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
  return parts.replace(" ", "T");
}
