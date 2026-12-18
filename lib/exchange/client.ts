import "server-only";

import { headers } from "next/headers";

import { EXCHANGE_TIMEOUT_MS } from "@/lib/constants";
import type { Json } from "@/lib/types";

/*
 * HTTP-клиент 1С (SPEC §7.4). Сайт общается с учётной системой только через него.
 * Замена эмулятора на реальную базу = ONEC_BASE_URL, ONEC_USERNAME, ONEC_PASSWORD.
 */

export type OnecErrorKind = "config" | "timeout" | "network";

export type OnecResponse = {
  /** HTTP-статус; 0 — ответа не было (таймаут, сеть, нет настроек). */
  status: number;
  body: Json | null;
  durationMs: number;
  /** Техническая причина, если ответа не было; иначе null. */
  error: string | null;
  errorKind: OnecErrorKind | null;
  /** Полный адрес запроса в читаемом виде (для журнала). */
  url: string;
};

export type OnecFetchInit = {
  method?: "GET" | "POST";
  body?: Json;
  headers?: Record<string, string>;
};

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/** Базовый адрес 1С: ONEC_BASE_URL, иначе встроенный эмулятор на origin текущего запроса. */
export async function resolveOnecBaseUrl(): Promise<string | null> {
  const configured = process.env.ONEC_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  try {
    const requestHeaders = await headers();
    const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    if (host) {
      const protocol = LOCAL_HOST.test(host) ? "http" : "https";
      return `${protocol}://${host}/api/1c`;
    }
  } catch {
    // Вне HTTP-запроса (скрипты) заголовков нет — пробуем адрес деплоя ниже.
  }

  const deployment = process.env.VERCEL_URL?.trim();
  return deployment ? `https://${deployment}/api/1c` : null;
}

function readable(url: string): string {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}

/** Адрес запроса в читаемом виде — для записи в журнал до отправки. */
export async function resolveOnecUrl(path: string): Promise<string | null> {
  const base = await resolveOnecBaseUrl();
  return base ? readable(`${base}${path.startsWith("/") ? path : `/${path}`}`) : null;
}

/** Заголовки запроса к 1С. Authorization попадает в журнал только в виде «Basic ***». */
export function onecRequestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const username = process.env.ONEC_USERNAME ?? "";
  const password = process.env.ONEC_PASSWORD ?? "";
  const credentials = Buffer.from(`${username}:${password}`, "utf8").toString("base64");
  return {
    Accept: "application/json",
    "Content-Type": "application/json; charset=utf-8",
    Authorization: `Basic ${credentials}`,
    ...extra,
  };
}

async function readBody(response: Response): Promise<Json | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as Json;
  } catch {
    return { raw: text.slice(0, 2000) };
  }
}

/**
 * Запрос к 1С: Basic-авторизация, таймаут 8 с, замер длительности.
 * Никогда не бросает исключений: при сбое возвращает status 0 и причину в error.
 */
export async function onecFetch(path: string, init: OnecFetchInit = {}): Promise<OnecResponse> {
  const startedAt = Date.now();
  const elapsed = () => Date.now() - startedAt;

  const base = await resolveOnecBaseUrl();
  if (!base) {
    return {
      status: 0,
      body: null,
      durationMs: elapsed(),
      error: "Не задан адрес 1С: заполните ONEC_BASE_URL",
      errorKind: "config",
      url: path,
    };
  }
  if (!process.env.ONEC_USERNAME || !process.env.ONEC_PASSWORD) {
    return {
      status: 0,
      body: null,
      durationMs: elapsed(),
      error: "Не заданы логин и пароль обмена: заполните ONEC_USERNAME и ONEC_PASSWORD",
      errorKind: "config",
      url: readable(`${base}${path}`),
    };
  }

  const target = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const url = readable(target);

  try {
    const response = await fetch(new URL(target), {
      method: init.method ?? "GET",
      headers: onecRequestHeaders(init.headers),
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
    });
    const body = await readBody(response);
    return { status: response.status, body, durationMs: elapsed(), error: null, errorKind: null, url };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    const timedOut = name === "TimeoutError" || name === "AbortError";
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : null;
    return {
      status: 0,
      body: null,
      durationMs: elapsed(),
      error: timedOut
        ? `Превышено время ожидания ответа (${EXCHANGE_TIMEOUT_MS / 1000} с)`
        : (cause ?? (error instanceof Error ? error.message : "Сетевая ошибка")),
      errorKind: timedOut ? "timeout" : "network",
      url,
    };
  }
}
