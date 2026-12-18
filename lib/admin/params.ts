/* Разбор и сборка параметров URL для фильтров админ-панели. Без зависимостей от сервера. */

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/** Первое значение параметра, обрезанное; пустая строка → undefined. */
export function readParam(params: SearchParamsRecord, key: string): string | undefined {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Значение из списка допустимых или undefined. */
export function readEnumParam<T extends string>(
  params: SearchParamsRecord,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = readParam(params, key);
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

/** Номер страницы (с 1). */
export function readPage(params: SearchParamsRecord): number {
  const n = Number(readParam(params, "page"));
  return Number.isInteger(n) && n > 1 ? Math.min(n, 10000) : 1;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

/** Строка поиска без символов, ломающих фильтры PostgREST (`,()*%\`), до 100 символов. */
export function sanitizeSearch(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  return cleaned || undefined;
}

/**
 * Собирает адрес страницы с текущими параметрами и изменениями.
 * `undefined` / пустая строка удаляют параметр.
 */
export function buildHref(
  pathname: string,
  current: SearchParamsRecord,
  changes: Record<string, string | number | undefined | null> = {},
): string {
  const query = new URLSearchParams();
  for (const [key, raw] of Object.entries(current)) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value) query.set(key, value);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === null || value === "") query.delete(key);
    else query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${pathname}?${text}` : pathname;
}
