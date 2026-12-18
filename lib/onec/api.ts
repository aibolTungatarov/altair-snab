import "server-only";

import { timingSafeEqual } from "node:crypto";

import { getOnecSettings, MAX_LATENCY_MS, onecDb } from "@/lib/onec/db";
import {
  BASE_NAME,
  BASE_VERSION,
  counterpartyEntity,
  ENTITY_SETS,
  metadataUrl,
  ODATA_ROOT,
  odataError,
  orderEntity,
  productEntity,
  UNAVAILABLE_MESSAGE,
  UUID_PATTERN,
  type EntitySet,
} from "@/lib/onec/odata";
import type { OnecCounterparty, OnecOrder, OnecOrderItem } from "@/lib/types";

/*
 * Мок OData-интерфейса 1С (SPEC §7.2): авторизация, задержка и доступность из onec_settings, роутер по пути.
 */

type Reply = { status: number; body: unknown; headers?: Record<string, string> };

type SetConfig = {
  table: "onec_products" | "onec_counterparties" | "onec_orders";
  orderBy: { column: string; ascending: boolean };
  /** Поля, доступные в $filter=<Поле> eq '<значение>'. */
  filters: Record<string, { column: string; uuid?: boolean }>;
  toEntity: (row: never) => Record<string, unknown>;
};

const SETS: Record<EntitySet, SetConfig> = {
  Catalog_Номенклатура: {
    table: "onec_products",
    orderBy: { column: "sku", ascending: true },
    filters: {
      Артикул: { column: "sku" },
      Description: { column: "description" },
      Ref_Key: { column: "ref_key", uuid: true },
    },
    toEntity: productEntity as (row: never) => Record<string, unknown>,
  },
  Catalog_Контрагенты: {
    table: "onec_counterparties",
    orderBy: { column: "code", ascending: true },
    filters: {
      ИНН: { column: "inn" },
      Code: { column: "code" },
      ВнешнийИдентификатор: { column: "external_id", uuid: true },
      Ref_Key: { column: "ref_key", uuid: true },
    },
    toEntity: counterpartyEntity as (row: never) => Record<string, unknown>,
  },
  Document_ЗаказКлиента: {
    table: "onec_orders",
    orderBy: { column: "date", ascending: false },
    filters: {
      Number: { column: "number" },
      НомерНаСайте: { column: "site_number" },
      ВнешнийИдентификатор: { column: "external_id", uuid: true },
      Контрагент_Key: { column: "counterparty_key", uuid: true },
      Ref_Key: { column: "ref_key", uuid: true },
    },
    toEntity: orderEntity as (row: never) => Record<string, unknown>,
  },
};

const FILTER_PATTERN = /^\s*([\p{L}_][\p{L}\p{N}_]*)\s+eq\s+(?:guid)?'((?:[^']|'')*)'\s*$/u;
const KEY_PATTERN = /^([^()]+)\(guid'([^']*)'\)$/;
const MAX_PAGE = 1000;
const UNIQUE_VIOLATION = "23505";

function fail(status: number, message: string, headers?: Record<string, string>): Reply {
  return { status, body: odataError(status, message), headers };
}

function isEntitySet(value: string): value is EntitySet {
  return (ENTITY_SETS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function authorized(request: Request): boolean {
  const username = process.env.ONEC_USERNAME;
  const password = process.env.ONEC_PASSWORD;
  const header = request.headers.get("authorization");
  if (!username || !password || !header) return false;
  const match = /^Basic\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  const received = Buffer.from(Buffer.from(match[1], "base64").toString("utf8"), "utf8");
  const expected = Buffer.from(`${username}:${password}`, "utf8");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

function requestOrigin(request: Request): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return new URL(request.url).origin;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

function nonNegativeInt(value: string | null): number | null | "invalid" {
  if (value === null) return null;
  if (!/^\d+$/.test(value.trim())) return "invalid";
  return Number(value.trim());
}

async function listEntities(set: EntitySet, request: Request): Promise<Reply> {
  const config = SETS[set];
  const params = new URL(request.url).searchParams;
  const top = nonNegativeInt(params.get("$top"));
  const skip = nonNegativeInt(params.get("$skip"));
  if (top === "invalid" || skip === "invalid") {
    return fail(400, "Параметры $top и $skip должны быть неотрицательными целыми числами");
  }

  let query = onecDb().from(config.table).select("*");

  const filter = params.get("$filter");
  if (filter !== null && filter.trim() !== "") {
    const match = FILTER_PATTERN.exec(filter);
    const field = match ? config.filters[match[1]] : undefined;
    if (!match || !field) {
      return fail(
        400,
        `Неподдерживаемое условие $filter. Доступно сравнение «Поле eq 'значение'» по полям: ${Object.keys(config.filters).join(", ")}`,
      );
    }
    const value = match[2].replaceAll("''", "'");
    if (field.uuid && !UUID_PATTERN.test(value)) {
      return { status: 200, body: { "odata.metadata": metadataUrl(requestOrigin(request), set), value: [] } };
    }
    query = query.eq(field.column, value);
  }

  const offset = skip ?? 0;
  const limit = Math.min(top ?? MAX_PAGE, MAX_PAGE);
  if (limit === 0) {
    return { status: 200, body: { "odata.metadata": metadataUrl(requestOrigin(request), set), value: [] } };
  }
  const { data, error } = await query
    .order(config.orderBy.column, { ascending: config.orderBy.ascending })
    .range(offset, offset + limit - 1);
  if (error) return fail(500, "Внутренняя ошибка базы 1С при чтении данных");

  return {
    status: 200,
    body: {
      "odata.metadata": metadataUrl(requestOrigin(request), set),
      value: (data ?? []).map((row) => config.toEntity(row as never)),
    },
  };
}

async function getEntity(set: EntitySet, ref: string, request: Request): Promise<Reply> {
  const config = SETS[set];
  if (!UUID_PATTERN.test(ref)) return fail(400, "Некорректный ключ объекта: ожидается guid'…'");
  const { data, error } = await onecDb().from(config.table).select("*").eq("ref_key", ref).maybeSingle();
  if (error) return fail(500, "Внутренняя ошибка базы 1С при чтении данных");
  if (!data) return fail(404, `Объект не найден: ${set}(guid'${ref}')`);
  return {
    status: 200,
    body: { "odata.metadata": metadataUrl(requestOrigin(request), set, true), ...config.toEntity(data as never) },
  };
}

async function createCounterparty(payload: Record<string, unknown>, origin: string): Promise<Reply> {
  const description = text(payload.Description, 300);
  if (!description) return fail(400, "Не заполнено наименование контрагента (Description)");

  const externalRaw = payload["ВнешнийИдентификатор"];
  const externalId = typeof externalRaw === "string" && externalRaw.trim() ? externalRaw.trim() : null;
  if (externalId && !UUID_PATTERN.test(externalId)) {
    return fail(400, "ВнешнийИдентификатор должен быть UUID");
  }

  const fields = {
    description,
    inn: text(payload["ИНН"], 20),
    kpp: text(payload["КПП"], 20),
    legal_address: text(payload["ЮридическийАдрес"]),
    phone: text(payload["Телефон"], 50),
    email: text(payload.Email, 200),
  };
  const db = onecDb();
  const metadata = metadataUrl(origin, "Catalog_Контрагенты", true);

  const updateExisting = async (): Promise<Reply | null> => {
    if (!externalId) return null;
    const { data } = await db
      .from("onec_counterparties")
      .update(fields)
      .eq("external_id", externalId)
      .select("*")
      .maybeSingle<OnecCounterparty>();
    return data ? { status: 200, body: { "odata.metadata": metadata, ...counterpartyEntity(data) } } : null;
  };

  const existing = await updateExisting();
  if (existing) return existing;

  const { data, error } = await db
    .from("onec_counterparties")
    .insert({ ...fields, external_id: externalId })
    .select("*")
    .single<OnecCounterparty>();
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      const raced = await updateExisting();
      if (raced) return raced;
    }
    return fail(500, "Внутренняя ошибка базы 1С при записи контрагента");
  }
  return { status: 201, body: { "odata.metadata": metadata, ...counterpartyEntity(data) } };
}

function parseItems(raw: unknown): { items: OnecOrderItem[] } | { error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: "Табличная часть «Товары» не заполнена" };
  }
  const items: OnecOrderItem[] = [];
  for (const [index, row] of raw.entries()) {
    const line = index + 1;
    if (!isRecord(row)) return { error: `Товары, строка ${line}: некорректные данные` };
    const qty = row["Количество"];
    const price = row["Цена"];
    const sum = row["Сумма"];
    const sku = text(row["Артикул"], 100);
    const name = text(row["Наименование"], 300);
    if (!sku || !name) return { error: `Товары, строка ${line}: не заполнены артикул или наименование` };
    if (typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0) {
      return { error: `Товары, строка ${line}: количество должно быть больше нуля` };
    }
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      return { error: `Товары, строка ${line}: некорректная цена` };
    }
    if (typeof sum !== "number" || !Number.isFinite(sum) || Math.abs(round2(price * qty) - sum) > 0.01) {
      return { error: `Товары, строка ${line}: сумма не равна цене, умноженной на количество` };
    }
    const nomenclature = row["Номенклатура_Key"];
    items.push({
      LineNumber: line,
      Номенклатура_Key: typeof nomenclature === "string" && UUID_PATTERN.test(nomenclature) ? nomenclature : "",
      Артикул: sku,
      Наименование: name,
      ЕдиницаИзмерения: text(row["ЕдиницаИзмерения"], 20) ?? "шт",
      Количество: qty,
      Цена: price,
      Сумма: sum,
    });
  }
  return { items };
}

async function createOrder(payload: Record<string, unknown>, origin: string): Promise<Reply> {
  const externalId = payload["ВнешнийИдентификатор"];
  if (typeof externalId !== "string" || !UUID_PATTERN.test(externalId)) {
    return fail(400, "Не заполнен ВнешнийИдентификатор (UUID заказа на сайте)");
  }

  const db = onecDb();
  const metadata = metadataUrl(origin, "Document_ЗаказКлиента", true);
  const findExisting = async (): Promise<Reply | null> => {
    const { data } = await db.from("onec_orders").select("*").eq("external_id", externalId).maybeSingle<OnecOrder>();
    return data ? { status: 200, body: { "odata.metadata": metadata, ...orderEntity(data) } } : null;
  };

  // Идемпотентность: повторная передача того же заказа возвращает уже созданный документ.
  const existing = await findExisting();
  if (existing) return existing;

  const counterpartyKey = payload["Контрагент_Key"];
  if (typeof counterpartyKey !== "string" || !UUID_PATTERN.test(counterpartyKey)) {
    return fail(400, "Не указан контрагент (Контрагент_Key)");
  }
  const { data: counterparty } = await db
    .from("onec_counterparties")
    .select("ref_key")
    .eq("ref_key", counterpartyKey)
    .maybeSingle<{ ref_key: string }>();
  if (!counterparty) return fail(400, `Контрагент не найден: guid'${counterpartyKey}'`);

  const parsed = parseItems(payload["Товары"]);
  if ("error" in parsed) return fail(400, parsed.error);

  const total = payload["СуммаДокумента"];
  const itemsTotal = round2(parsed.items.reduce((acc, item) => acc + item.Сумма, 0));
  if (typeof total !== "number" || !Number.isFinite(total) || Math.abs(itemsTotal - total) > 0.01) {
    return fail(
      400,
      `СуммаДокумента (${typeof total === "number" ? total : "не указана"}) не совпадает с суммой по строкам (${itemsTotal})`,
    );
  }

  const { data, error } = await db
    .from("onec_orders")
    .insert({
      external_id: externalId,
      site_number: text(payload["НомерНаСайте"], 50),
      counterparty_key: counterpartyKey,
      status: "new",
      total,
      comment: text(payload["Комментарий"], 2000),
      delivery_address: text(payload["АдресДоставки"], 500),
      items: parsed.items,
    })
    .select("*")
    .single<OnecOrder>();
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      const raced = await findExisting();
      if (raced) return raced;
    }
    return fail(500, "Внутренняя ошибка базы 1С при записи документа");
  }
  return { status: 201, body: { "odata.metadata": metadata, ...orderEntity(data) } };
}

async function readPayload(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(await request.text());
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function route(request: Request, segments: string[]): Promise<Reply> {
  const method = request.method.toUpperCase();
  const path = `/${segments.join("/")}`;

  if (path === "/hs/exchange/ping") {
    if (method !== "GET") return fail(405, "Метод не поддерживается", { Allow: "GET" });
    return { status: 200, body: { status: "ok", База: BASE_NAME, Версия: BASE_VERSION } };
  }

  if (path !== ODATA_ROOT && !path.startsWith(`${ODATA_ROOT}/`)) {
    return fail(404, `Ресурс не найден: ${path}`);
  }
  const rest = segments.slice(2);

  if (rest.length === 0) {
    if (method !== "GET") return fail(405, "Метод не поддерживается", { Allow: "GET" });
    return {
      status: 200,
      body: {
        "odata.metadata": `${requestOrigin(request)}/api/1c${ODATA_ROOT}/$metadata`,
        value: ENTITY_SETS.map((name) => ({ name, url: name })),
      },
    };
  }
  if (rest.length > 1) return fail(404, `Ресурс не найден: ${path}`);

  const resource = rest[0];
  const keyed = KEY_PATTERN.exec(resource);
  const setName = keyed ? keyed[1] : resource;
  if (!isEntitySet(setName)) return fail(404, `Набор сущностей не найден: ${setName}`);

  if (keyed) {
    if (method !== "GET") return fail(405, "Изменение объектов через этот интерфейс не поддерживается", { Allow: "GET" });
    return getEntity(setName, keyed[2], request);
  }

  if (method === "GET") return listEntities(setName, request);
  if (method === "POST") {
    if (setName === "Catalog_Номенклатура") {
      return fail(405, "Номенклатура ведётся в 1С и доступна только для чтения", { Allow: "GET" });
    }
    const payload = await readPayload(request);
    if (!payload) return fail(400, "Тело запроса должно быть JSON-объектом");
    return setName === "Catalog_Контрагенты"
      ? createCounterparty(payload, requestOrigin(request))
      : createOrder(payload, requestOrigin(request));
  }
  return fail(405, "Метод не поддерживается", { Allow: "GET, POST" });
}

function decodeSegments(raw: string[]): string[] | null {
  try {
    return raw.map((segment) => decodeURIComponent(segment)).filter((segment) => segment !== "");
  } catch {
    return null;
  }
}

/** Точка входа мок-API 1С: (1) Basic-авторизация, (2) задержка и доступность, (3) роутер. */
export async function handleOnecRequest(request: Request, rawSegments: string[]): Promise<Response> {
  let reply: Reply;

  if (!authorized(request)) {
    reply = fail(401, "Требуется авторизация: неверный логин или пароль пользователя обмена", {
      "WWW-Authenticate": 'Basic realm="1C:Enterprise", charset="UTF-8"',
    });
  } else {
    try {
      const settings = await getOnecSettings();
      const latency = Math.min(Math.max(settings.latency_ms, 0), MAX_LATENCY_MS);
      if (latency > 0) await sleep(latency);

      if (!settings.is_available) {
        reply = fail(503, UNAVAILABLE_MESSAGE, { "Retry-After": "60" });
      } else {
        const segments = decodeSegments(rawSegments);
        reply = segments ? await route(request, segments) : fail(400, "Некорректный адрес запроса");
      }
    } catch (error) {
      console.error("Эмулятор 1С:", error instanceof Error ? error.message : error);
      reply = fail(500, "Внутренняя ошибка базы 1С");
    }
  }

  return new Response(JSON.stringify(reply.body), {
    status: reply.status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...reply.headers,
    },
  });
}
