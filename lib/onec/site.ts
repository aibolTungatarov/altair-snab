import "server-only";

import { headers } from "next/headers";

import { EXCHANGE_TIMEOUT_MS } from "@/lib/constants";

/*
 * Исходящие вызовы «1С → сайт». Эмулятор не пишет таблицы сайта напрямую (SPEC §7.1):
 * статусы и цены уходят по HTTP на /api/exchange/1c/* с секретом X-Exchange-Secret.
 */

export type SiteCallResult = {
  ok: boolean;
  status: number;
  body: Record<string, unknown> | null;
  /** Понятное описание сбоя; null при успехе. */
  error: string | null;
};

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/** Origin сайта, на котором открыт эмулятор: туда же уходят вебхуки. */
export async function getSiteOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  return `${LOCAL_HOST.test(host) ? "http" : "https"}://${host}`;
}

export async function callSite(path: "/api/exchange/1c/order-status" | "/api/exchange/1c/catalog", payload: unknown): Promise<SiteCallResult> {
  const secret = process.env.EXCHANGE_WEBHOOK_SECRET;
  if (!secret) {
    return { ok: false, status: 0, body: null, error: "Не задан секрет обмена EXCHANGE_WEBHOOK_SECRET" };
  }

  try {
    const origin = await getSiteOrigin();
    const response = await fetch(`${origin}${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "1C+Enterprise/8.3 (emulator)",
        "X-Exchange-Secret": secret,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
    });
    const text = await response.text();
    let body: Record<string, unknown> | null = null;
    try {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      body = null;
    }
    if (response.ok) return { ok: true, status: response.status, body, error: null };
    const details = typeof body?.["Ошибка"] === "string" ? body["Ошибка"] : "запрос отклонён";
    return { ok: false, status: response.status, body, error: `Сайт ответил ${response.status}: ${details}` };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    const timedOut = name === "TimeoutError" || name === "AbortError";
    return {
      ok: false,
      status: 0,
      body: null,
      error: timedOut
        ? `Сайт не ответил за ${EXCHANGE_TIMEOUT_MS / 1000} с`
        : "Не удалось связаться с сайтом: сетевая ошибка",
    };
  }
}
