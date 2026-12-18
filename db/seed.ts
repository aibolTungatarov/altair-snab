import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

import { createClient } from "@supabase/supabase-js";

import { CURRENCY, DEMO_EMAIL_DOMAIN, DEMO_PASSWORD, EXCHANGE_ACTOR } from "../lib/constants";
import { connect, requireEnv, type Sql } from "../scripts/_db";
import {
  CATEGORIES,
  COMPANIES,
  LEADS,
  MANAGER_NAME,
  ORDERS,
  PARTNER_NAME,
  PRODUCTS,
  USERS,
  type SeedCompanyKey,
  type SeedUserKey,
} from "./seed-data";

/*
 * Сид демо-данных (SPEC §5). Идемпотентный: идентификаторы детерминированы,
 * повторный запуск обновляет справочники и пересоздаёт только «свои» заказы и записи журнала.
 */

type Row = Record<string, unknown>;

/* ===== Вспомогательное ===== */

/** Детерминированный UUID по ключу — чтобы повторный сид попадал в те же строки. */
function uid(key: string): string {
  const h = createHash("md5").update(`altair-snab:${key}`).digest("hex").split("");
  h[12] = "4";
  h[16] = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  const s = h.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;
const NOW = Date.now();

/** Момент «N дней назад в HH:MM по Москве». */
function at(daysAgo: number, time: string, plusSeconds = 0): Date {
  const [hh, mm] = time.split(":").map(Number);
  const msk = new Date(NOW + MSK_OFFSET_MS);
  const utc = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate() - daysAgo, hh, mm, 0);
  return new Date(utc - MSK_OFFSET_MS + plusSeconds * 1000);
}

function plus(date: Date, ms: number): Date {
  return new Date(date.getTime() + ms);
}

function iso(date: Date): string {
  return date.toISOString();
}

/** Дата и время для тел OData: «2026-12-19T09:15:00» по Москве. */
function onecDate(date: Date): string {
  return new Date(date.getTime() + MSK_OFFSET_MS).toISOString().slice(0, 19);
}

function dateOnly(date: Date): string {
  return new Date(date.getTime() + MSK_OFFSET_MS).toISOString().slice(0, 10);
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh",
  щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function upsert(sql: Sql, table: string, rows: Row[], conflict: string): Promise<void> {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const updates = columns
    .filter((c) => c !== conflict)
    .map((c) => `"${c}" = excluded."${c}"`)
    .join(", ");
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    await sql`
      insert into ${sql(table)} ${sql(chunk as never, ...(columns as never[]))}
      on conflict (${sql(conflict)}) do update set ${sql.unsafe(updates)}
    `;
  }
}

async function insert(sql: Sql, table: string, rows: Row[]): Promise<void> {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    await sql`insert into ${sql(table)} ${sql(chunk as never, ...(columns as never[]))}`;
  }
}

/* ===== Пользователи auth ===== */

export function demoEmail(key: SeedUserKey): string {
  return `${USERS[key].local}@${DEMO_EMAIL_DOMAIN}`;
}

/** Создаёт (или обновляет) демо-пользователей через Admin API Supabase. Возвращает их id. */
export async function ensureAuthUsers(): Promise<Record<SeedUserKey, string>> {
  const supabase = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const existing = new Map<string, string>();
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Не удалось получить список пользователей: ${error.message}`);
    for (const user of data.users) {
      if (user.email) existing.set(user.email.toLowerCase(), user.id);
    }
    if (data.users.length < 200) break;
  }

  const ids = {} as Record<SeedUserKey, string>;
  for (const key of Object.keys(USERS) as SeedUserKey[]) {
    const email = demoEmail(key);
    const found = existing.get(email);
    if (found) {
      const { error } = await supabase.auth.admin.updateUserById(found, {
        password: DEMO_PASSWORD,
        email_confirm: true,
      });
      if (error) throw new Error(`Не удалось обновить пользователя ${email}: ${error.message}`);
      ids[key] = found;
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: USERS[key].full_name },
      });
      if (error || !data.user) {
        throw new Error(`Не удалось создать пользователя ${email}: ${error?.message ?? "нет данных"}`);
      }
      ids[key] = data.user.id;
    }
  }
  return ids;
}

/* ===== Данные ===== */

const COMPANY_IDS: Record<SeedCompanyKey, string> = {
  stroymaster: uid("company:stroymaster"),
  kovalev: uid("company:kovalev"),
  vektor: uid("company:vektor"),
};
const COUNTERPARTY_REF = uid("onec:counterparty:stroymaster");
const COUNTERPARTY_CODE = "00-000318";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", Accept: "application/json" };
const ODATA = "/api/1c/odata/standard.odata";
const ERROR_503 = {
  "odata.error": {
    code: "503",
    message: { lang: "ru", value: "База 1С недоступна: выполняется регламентное обновление" },
  },
};
const ERROR_503_TEXT = "1С ответила 503: база недоступна, выполняется регламентное обновление";

export async function seedData(sql: Sql, userIds: Record<SeedUserKey, string>): Promise<void> {
  /* --- Категории и товары --- */
  const categoryIds = new Map(CATEGORIES.map((c) => [c.slug, uid(`category:${c.slug}`)]));
  await upsert(
    sql,
    "categories",
    CATEGORIES.map((c) => ({
      id: categoryIds.get(c.slug),
      slug: c.slug,
      name: c.name,
      description: c.description,
      icon: c.icon,
      sort: c.sort,
    })),
    "id",
  );

  const catalogUpdatedAt = at(2, "08:00");
  const products = PRODUCTS.map((p) => ({
    ...p,
    id: uid(`product:${p.sku}`),
    onec_ref: uid(`onec:product:${p.sku}`),
    slug: `${slugify(p.name)}-${p.sku.toLowerCase()}`,
  }));
  const bySku = new Map(products.map((p) => [p.sku, p]));

  await upsert(
    sql,
    "products",
    products.map((p) => ({
      id: p.id,
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      category_id: categoryIds.get(p.category),
      brand: p.brand,
      description: p.description,
      specs: sql.json(p.specs),
      unit: p.unit,
      pack_size: p.packSize,
      base_price: p.price,
      stock: p.stock,
      image_url: null,
      is_active: true,
      onec_ref: p.onec_ref,
      created_at: iso(at(40, "12:00")),
      updated_at: iso(catalogUpdatedAt),
    })),
    "id",
  );
  // Триггер updated_at сработал бы на повторном сиде — возвращаем дату последней выгрузки из 1С.
  await sql`alter table products disable trigger products_set_updated_at`;
  await sql`update products set updated_at = ${iso(catalogUpdatedAt)}::timestamptz where id = any(${products.map((p) => p.id)}::uuid[])`;
  await sql`alter table products enable trigger products_set_updated_at`;

  await upsert(
    sql,
    "onec_products",
    products.map((p) => ({
      ref_key: p.onec_ref,
      sku: p.sku,
      description: p.name,
      unit: p.unit,
      price: p.price,
      stock: p.stock,
      updated_at: iso(catalogUpdatedAt),
    })),
    "ref_key",
  );

  await upsert(sql, "onec_settings", [{ id: 1, is_available: true, latency_ms: 400, updated_at: iso(new Date(NOW)) }], "id");

  /* --- Компании и профили --- */
  await upsert(
    sql,
    "companies",
    (Object.keys(COMPANIES) as SeedCompanyKey[]).map((key) => {
      const c = COMPANIES[key];
      const approved = c.status === "approved";
      return {
        id: COMPANY_IDS[key],
        name: c.name,
        inn: c.inn,
        kpp: c.kpp,
        legal_address: c.legal_address,
        city: c.city,
        phone: c.phone,
        email: c.email,
        website: c.website,
        business_type: c.business_type,
        comment: c.comment,
        status: c.status,
        discount_percent: c.discount_percent,
        reject_reason: c.reject_reason,
        reviewed_at: c.reviewedDaysAgo === null ? null : iso(at(c.reviewedDaysAgo, "11:30")),
        reviewed_by: c.reviewedDaysAgo === null ? null : userIds.admin,
        onec_ref: approved ? COUNTERPARTY_REF : null,
        onec_code: approved ? COUNTERPARTY_CODE : null,
        created_at: iso(at(c.createdDaysAgo, "10:05")),
      };
    }),
    "id",
  );

  await upsert(
    sql,
    "profiles",
    (Object.keys(USERS) as SeedUserKey[]).map((key) => {
      const u = USERS[key];
      return {
        id: userIds[key],
        role: u.role,
        full_name: u.full_name,
        phone: u.phone,
        job_title: u.job_title,
        company_id: u.company ? COMPANY_IDS[u.company] : null,
        created_at: iso(at(u.company ? COMPANIES[u.company].createdDaysAgo : 60, "10:05")),
      };
    }),
    "id",
  );

  const sm = COMPANIES.stroymaster;
  const counterpartyCreatedAt = at(sm.reviewedDaysAgo ?? 26, "11:30", 2);
  await upsert(
    sql,
    "onec_counterparties",
    [
      {
        ref_key: COUNTERPARTY_REF,
        code: COUNTERPARTY_CODE,
        description: sm.name,
        inn: sm.inn,
        kpp: sm.kpp,
        legal_address: sm.legal_address,
        phone: sm.phone,
        email: sm.email,
        external_id: COMPANY_IDS.stroymaster,
        created_at: iso(counterpartyCreatedAt),
      },
    ],
    "ref_key",
  );

  /* --- Заказы, документы 1С, история, журнал обмена --- */
  const orderRows: Row[] = [];
  const itemRows: Row[] = [];
  const historyRows: Row[] = [];
  const onecOrderRows: Row[] = [];
  const logRows: Row[] = [];

  const log = (row: {
    key: string;
    created_at: Date;
    direction: "outbound" | "inbound";
    operation: string;
    entity_type: string;
    entity_id: string | null;
    entity_label: string;
    method: string;
    url: string;
    request_headers: Row;
    request_body: unknown;
    response_status: number;
    response_body: unknown;
    duration_ms: number;
    status: "success" | "error";
    error_message?: string | null;
    attempt?: number;
    parent_key?: string | null;
    correlation_key?: string;
  }) => {
    logRows.push({
      id: uid(`log:${row.key}`),
      created_at: iso(row.created_at),
      direction: row.direction,
      operation: row.operation,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      entity_label: row.entity_label,
      method: row.method,
      url: row.url,
      request_headers: sql.json(row.request_headers as never),
      request_body: sql.json(row.request_body as never),
      response_status: row.response_status,
      response_body: sql.json(row.response_body as never),
      duration_ms: row.duration_ms,
      status: row.status,
      error_message: row.error_message ?? null,
      attempt: row.attempt ?? 1,
      parent_id: row.parent_key ? uid(`log:${row.parent_key}`) : null,
      correlation_id: uid(`corr:${row.correlation_key ?? row.key}`),
    });
  };

  // Контрагент ушёл в 1С в момент одобрения заявки.
  const counterpartyBody = {
    Description: sm.name,
    ИНН: sm.inn,
    КПП: sm.kpp,
    ЮридическийАдрес: sm.legal_address,
    Телефон: sm.phone,
    Email: sm.email,
    ВнешнийИдентификатор: COMPANY_IDS.stroymaster,
  };
  log({
    key: "counterparty:stroymaster",
    created_at: at(sm.reviewedDaysAgo ?? 26, "11:30", 1),
    direction: "outbound",
    operation: "counterparty.create",
    entity_type: "company",
    entity_id: COMPANY_IDS.stroymaster,
    entity_label: sm.name,
    method: "POST",
    url: `${ODATA}/Catalog_Контрагенты`,
    request_headers: { ...JSON_HEADERS, Authorization: "Basic ***" },
    request_body: counterpartyBody,
    response_status: 201,
    response_body: {
      "odata.metadata": `${ODATA}/$metadata#Catalog_Контрагенты/@Element`,
      Ref_Key: COUNTERPARTY_REF,
      Code: COUNTERPARTY_CODE,
      ...counterpartyBody,
    },
    duration_ms: 438,
    status: "success",
  });

  let siteNumber = 1001;
  let onecNumber = 4217;

  for (const o of ORDERS) {
    const orderId = uid(`order:${o.key}`);
    const number = `ЗП-${String(siteNumber).padStart(6, "0")}`;
    siteNumber += 1;
    const createdAt = o.minutesAgo !== undefined ? new Date(NOW - o.minutesAgo * 60_000) : at(o.createdDaysAgo, o.time);
    const desiredDate = dateOnly(plus(createdAt, o.desiredInDays * 86_400_000));

    const lines = o.items.map(([sku, qty], index) => {
      const product = bySku.get(sku);
      if (!product) throw new Error(`В сиде заказа ${o.key} неизвестный артикул ${sku}`);
      const price = round2(product.price * (1 - sm.discount_percent / 100));
      return { product, qty, line_no: index + 1, price, sum: round2(price * qty), baseSum: round2(product.price * qty) };
    });
    const subtotal = round2(lines.reduce((acc, l) => acc + l.baseSum, 0));
    const total = round2(lines.reduce((acc, l) => acc + l.sum, 0));

    const synced = o.exchange !== "failed";
    const onecRef = synced ? uid(`onec:order:${o.key}`) : null;
    const onecDocNumber = synced ? `АС00-${String(onecNumber).padStart(6, "0")}` : null;
    if (synced) onecNumber += 1;

    const acceptedAt = o.exchange === "retry" ? plus(createdAt, 14 * 60_000) : plus(createdAt, 2_000);
    const lastStep = o.steps.at(-1);
    const status = !synced ? "new" : (lastStep?.status ?? "accepted");
    const lastChangeAt = lastStep ? at(lastStep.daysAgo, lastStep.time) : synced ? acceptedAt : createdAt;
    const hasManager = o.steps.length > 0;

    orderRows.push({
      id: orderId,
      number,
      company_id: COMPANY_IDS.stroymaster,
      user_id: userIds.partner,
      status,
      exchange_status: synced ? "synced" : "error",
      exchange_error: synced ? null : ERROR_503_TEXT,
      subtotal,
      discount_percent: sm.discount_percent,
      total,
      items_count: lines.length,
      comment: o.comment,
      delivery_address: o.delivery_address,
      desired_date: desiredDate,
      onec_ref: onecRef,
      onec_number: onecDocNumber,
      manager_name: hasManager ? MANAGER_NAME : null,
      created_at: iso(createdAt),
      updated_at: iso(lastChangeAt),
    });

    for (const l of lines) {
      itemRows.push({
        id: uid(`order-item:${o.key}:${l.line_no}`),
        order_id: orderId,
        product_id: l.product.id,
        line_no: l.line_no,
        sku: l.product.sku,
        name: l.product.name,
        unit: l.product.unit,
        qty: l.qty,
        base_price: l.product.price,
        price: l.price,
        sum: l.sum,
      });
    }

    historyRows.push({
      id: uid(`history:${o.key}:new`),
      order_id: orderId,
      status: "new",
      source: "portal",
      actor: PARTNER_NAME,
      comment: "Заказ оформлен в кабинете",
      created_at: iso(createdAt),
    });

    const onecItems = lines.map((l) => ({
      LineNumber: l.line_no,
      Номенклатура_Key: l.product.onec_ref,
      Артикул: l.product.sku,
      Наименование: l.product.name,
      ЕдиницаИзмерения: l.product.unit,
      Количество: l.qty,
      Цена: l.price,
      Сумма: l.sum,
    }));
    const requestBody = {
      Date: onecDate(createdAt),
      ВнешнийИдентификатор: orderId,
      НомерНаСайте: number,
      Контрагент_Key: COUNTERPARTY_REF,
      СуммаДокумента: total,
      Валюта: CURRENCY.code,
      АдресДоставки: o.delivery_address,
      ЖелаемаяДатаОтгрузки: desiredDate,
      Комментарий: o.comment ?? "",
      Товары: onecItems,
    };
    const requestHeaders = { ...JSON_HEADERS, Authorization: "Basic ***", "Idempotency-Key": orderId };
    const url = `${ODATA}/Document_ЗаказКлиента`;
    const durationBase = 380 + ((siteNumber * 37) % 190);

    if (o.exchange !== "ok") {
      log({
        key: `order:${o.key}:attempt1`,
        correlation_key: `order:${o.key}`,
        created_at: plus(createdAt, 1_000),
        direction: "outbound",
        operation: "order.create",
        entity_type: "order",
        entity_id: orderId,
        entity_label: number,
        method: "POST",
        url,
        request_headers: requestHeaders,
        request_body: requestBody,
        response_status: 503,
        response_body: ERROR_503,
        duration_ms: 412,
        status: "error",
        error_message: ERROR_503_TEXT,
      });
    }

    if (synced && onecRef && onecDocNumber) {
      const retried = o.exchange === "retry";
      log({
        key: retried ? `order:${o.key}:attempt2` : `order:${o.key}:attempt1`,
        correlation_key: `order:${o.key}`,
        created_at: plus(acceptedAt, -500),
        direction: "outbound",
        operation: "order.create",
        entity_type: "order",
        entity_id: orderId,
        entity_label: number,
        method: "POST",
        url,
        request_headers: requestHeaders,
        request_body: requestBody,
        response_status: 201,
        response_body: {
          "odata.metadata": `${ODATA}/$metadata#Document_ЗаказКлиента/@Element`,
          Ref_Key: onecRef,
          Number: onecDocNumber,
          Date: onecDate(acceptedAt),
          Posted: false,
          Статус: "Новый",
          Менеджер: null,
          ВнешнийИдентификатор: orderId,
          Контрагент_Key: COUNTERPARTY_REF,
          СуммаДокумента: total,
        },
        duration_ms: durationBase,
        status: "success",
        attempt: retried ? 2 : 1,
        parent_key: retried ? `order:${o.key}:attempt1` : null,
      });

      historyRows.push({
        id: uid(`history:${o.key}:accepted`),
        order_id: orderId,
        status: "accepted",
        source: "1c",
        actor: EXCHANGE_ACTOR,
        comment: `Документ ${onecDocNumber} создан`,
        created_at: iso(acceptedAt),
      });

      for (const step of o.steps) {
        const stepAt = at(step.daysAgo, step.time);
        historyRows.push({
          id: uid(`history:${o.key}:${step.status}`),
          order_id: orderId,
          status: step.status,
          source: "1c",
          actor: MANAGER_NAME,
          comment: step.comment ?? null,
          created_at: iso(stepAt),
        });
        log({
          key: `order:${o.key}:status:${step.status}`,
          correlation_key: `order:${o.key}:status:${step.status}`,
          created_at: stepAt,
          direction: "inbound",
          operation: "order.status",
          entity_type: "order",
          entity_id: orderId,
          entity_label: number,
          method: "POST",
          url: "/api/exchange/1c/order-status",
          request_headers: { ...JSON_HEADERS, "X-Exchange-Secret": "***" },
          request_body: {
            ВнешнийИдентификатор: orderId,
            Ref_Key: onecRef,
            Number: onecDocNumber,
            Статус: step.status,
            Менеджер: MANAGER_NAME,
            Комментарий: step.comment ?? "",
          },
          response_status: 200,
          response_body: { Результат: "ok", Заказ: number, Статус: step.status },
          duration_ms: 60 + ((siteNumber * 13 + step.daysAgo * 7) % 90),
          status: "success",
        });
      }

      const onecStatus = lastStep?.status ?? "new";
      onecOrderRows.push({
        ref_key: onecRef,
        number: onecDocNumber,
        date: iso(acceptedAt),
        external_id: orderId,
        site_number: number,
        counterparty_key: COUNTERPARTY_REF,
        status: onecStatus,
        manager: hasManager ? MANAGER_NAME : null,
        total,
        comment: o.comment,
        delivery_address: o.delivery_address,
        items: sql.json(onecItems),
        updated_at: iso(lastChangeAt),
      });
    }
  }

  // Последняя выгрузка цен и остатков из 1С.
  const importSkus = ["AS-GR-4125", "AS-CD-3125", "AS-FX-2035", "AS-GL-5010", "AS-VS-5520", "AS-LV-1824"];
  log({
    key: "catalog:import:last",
    created_at: catalogUpdatedAt,
    direction: "inbound",
    operation: "catalog.import",
    entity_type: "catalog",
    entity_id: null,
    entity_label: `Цены и остатки: ${importSkus.length} позиций`,
    method: "POST",
    url: "/api/exchange/1c/catalog",
    request_headers: { ...JSON_HEADERS, "X-Exchange-Secret": "***" },
    request_body: {
      Товары: importSkus.map((sku) => {
        const product = bySku.get(sku);
        if (!product) throw new Error(`Неизвестный артикул ${sku}`);
        return { Ref_Key: product.onec_ref, Артикул: sku, Цена: product.price, Остаток: product.stock };
      }),
    },
    response_status: 200,
    response_body: { Обновлено: importSkus.length, НеНайдено: [] },
    duration_ms: 184,
    status: "success",
  });

  const orderIds = orderRows.map((r) => r.id as string);
  const logIds = logRows.map((r) => r.id as string);

  await sql`delete from exchange_log where parent_id = any(${logIds}::uuid[])`;
  await sql`delete from exchange_log where id = any(${logIds}::uuid[])`;
  await sql`delete from onec_orders where external_id = any(${orderIds}::uuid[])`;
  await sql`delete from orders where id = any(${orderIds}::uuid[])`;

  await sql`alter table orders disable trigger orders_set_updated_at`;
  await insert(sql, "orders", orderRows);
  await sql`alter table orders enable trigger orders_set_updated_at`;
  await insert(sql, "order_items", itemRows);
  await insert(sql, "order_status_history", historyRows);
  await insert(sql, "onec_orders", onecOrderRows);
  // Сначала первые попытки, затем повторы (parent_id ссылается на первую попытку).
  await insert(sql, "exchange_log", logRows.filter((r) => r.parent_id === null));
  await insert(sql, "exchange_log", logRows.filter((r) => r.parent_id !== null));

  await sql`select setval('order_number_seq', greatest((select last_value from order_number_seq), ${siteNumber - 1}::bigint))`;
  await sql`select setval('onec_order_seq', greatest((select last_value from onec_order_seq), ${onecNumber - 1}::bigint))`;
  await sql`select setval('onec_counterparty_seq', greatest((select last_value from onec_counterparty_seq), 318::bigint))`;

  /* --- Обращения --- */
  await upsert(
    sql,
    "leads",
    LEADS.map((lead, index) => ({
      id: uid(`lead:${index}`),
      name: lead.name,
      company: lead.company,
      phone: lead.phone,
      email: lead.email,
      message: lead.message,
      source: lead.source,
      is_processed: lead.is_processed,
      created_at: iso(new Date(NOW - lead.hoursAgo * 3_600_000)),
    })),
    "id",
  );

  const [counts] = await sql<
    Array<{ users: number; categories: number; products: number; orders: number; history: number; log: number; onec_orders: number }>
  >`
    select
      (select count(*)::int from profiles) as users,
      (select count(*)::int from categories) as categories,
      (select count(*)::int from products) as products,
      (select count(*)::int from orders) as orders,
      (select count(*)::int from order_status_history) as history,
      (select count(*)::int from exchange_log) as log,
      (select count(*)::int from onec_orders) as onec_orders
  `;
  console.log(
    `✓ сид: пользователей ${counts.users}, категорий ${counts.categories}, товаров ${counts.products}, ` +
      `заказов ${counts.orders} (история: ${counts.history}), журнал обмена: ${counts.log}, документов 1С: ${counts.onec_orders}`,
  );
}

export async function seed(sql: Sql): Promise<void> {
  const userIds = await ensureAuthUsers();
  await sql.begin(async (tx) => {
    await seedData(tx as unknown as Sql, userIds);
  });
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isMain) {
  const sql = connect();
  seed(sql)
    .then(() => sql.end())
    .catch(async (error) => {
      console.error("✗ Ошибка сида:", error instanceof Error ? error.message : error);
      await sql.end();
      process.exit(1);
    });
}
