import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { connect, requireEnv } from "./_db";

/*
 * Дымовой тест обмена с 1С (SPEC §7.2–7.3). Запускается против работающего сервера:
 *   npm run smoke:exchange -- http://localhost:3004
 * Базовый адрес: аргумент, переменная SMOKE_BASE_URL, по умолчанию http://localhost:3004.
 * Скрипт сам создаёт тестовые данные и убирает их за собой; базу 1С оставляет в состоянии «доступна».
 */

const BASE = (process.argv[2] ?? process.env.SMOKE_BASE_URL ?? "http://localhost:3004").replace(/\/+$/, "");
const ODATA = `${BASE}/api/1c/odata/standard.odata`;
const USER_AGENT = `exchange-smoke/${randomUUID().slice(0, 8)}`;
const UNKNOWN_UUID = "00000000-0000-4000-8000-000000000000";

const admin = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
  auth: { autoRefreshToken: false, persistSession: false },
});
const onecUser = requireEnv("ONEC_USERNAME");
const onecPassword = requireEnv("ONEC_PASSWORD");
const webhookSecret = requireEnv("EXCHANGE_WEBHOOK_SECRET");

let passed = 0;
let failed = 0;
function check(name: string, pass: boolean, details = "") {
  if (pass) passed += 1;
  else failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${!pass && details ? ` — ${details}` : ""}`);
}

type Reply = { status: number; body: Record<string, unknown> | null; headers: Headers };

function basic(user: string, password: string): string {
  return `Basic ${Buffer.from(`${user}:${password}`, "utf8").toString("base64")}`;
}

async function call(url: string, init: { method?: string; headers?: Record<string, string>; body?: unknown } = {}): Promise<Reply> {
  const response = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
      ...(init.body === undefined ? {} : { "Content-Type": "application/json; charset=utf-8" }),
      ...init.headers,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await response.text();
  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    body = null;
  }
  return { status: response.status, body, headers: response.headers };
}

const onec = (path: string, init: { method?: string; body?: unknown } = {}) =>
  call(path.startsWith("http") ? path : `${ODATA}${path}`, { ...init, headers: { Authorization: basic(onecUser, onecPassword) } });

const webhook = (path: string, body: unknown, secret: string | null = webhookSecret) =>
  call(`${BASE}/api/exchange/1c/${path}`, {
    method: "POST",
    body,
    headers: secret === null ? {} : { "X-Exchange-Secret": secret },
  });

function odataErrorCode(reply: Reply): string | null {
  const error = reply.body?.["odata.error"];
  if (typeof error !== "object" || error === null) return null;
  const { code, message } = error as { code?: unknown; message?: { value?: unknown } };
  return typeof code === "string" && typeof message?.value === "string" && message.value.length > 0 ? code : null;
}

function values(reply: Reply): Record<string, unknown>[] {
  return Array.isArray(reply.body?.value) ? (reply.body.value as Record<string, unknown>[]) : [];
}

async function setAvailability(isAvailable: boolean, latencyMs: number) {
  const { error } = await admin.from("onec_settings").upsert({ id: 1, is_available: isAvailable, latency_ms: latencyMs }, { onConflict: "id" });
  if (error) throw new Error(`Не удалось изменить onec_settings: ${error.message}`);
}

async function historyCount(orderId: string, status: string): Promise<number> {
  const { count } = await admin
    .from("order_status_history")
    .select("id", { count: "exact", head: true })
    .eq("order_id", orderId)
    .eq("status", status);
  return count ?? 0;
}

type ProductSnapshot = { id: string; sku: string; onec_ref: string; base_price: number; stock: number; updated_at: string };

/** Возвращает товарам исходные цену, остаток и дату изменения (триггер updated_at отключается только для этой транзакции). */
async function restoreProducts(snapshots: ProductSnapshot[]): Promise<boolean> {
  if (snapshots.length === 0) return true;
  const sql = connect();
  try {
    await sql.begin(async (tx) => {
      await tx`set local session_replication_role = replica`;
      for (const product of snapshots) {
        await tx`
          update products
          set base_price = ${product.base_price}, stock = ${product.stock}, updated_at = ${product.updated_at}::timestamptz
          where id = ${product.id}::uuid
        `;
      }
    });
    return true;
  } catch {
    for (const product of snapshots) {
      await admin.from("products").update({ base_price: product.base_price, stock: product.stock }).eq("id", product.id);
    }
    return false;
  } finally {
    await sql.end();
  }
}

async function main() {
  console.log(`Дымовой тест обмена: ${BASE}\n`);

  const { data: settingsBefore } = await admin.from("onec_settings").select("latency_ms").eq("id", 1).maybeSingle<{ latency_ms: number }>();
  const originalLatency = settingsBefore?.latency_ms ?? 400;

  const { data: company } = await admin.from("companies").select("id, name").eq("status", "approved").order("created_at").limit(1).maybeSingle<{ id: string; name: string }>();
  const { data: partner } = company
    ? await admin.from("profiles").select("id").eq("company_id", company.id).limit(1).maybeSingle<{ id: string }>()
    : { data: null };
  const { data: siteProducts } = await admin
    .from("products")
    .select("id, sku, onec_ref, base_price, stock, updated_at")
    .order("sku")
    .limit(2)
    .returns<ProductSnapshot[]>();
  if (!company || !partner || !siteProducts || siteProducts.length < 2) {
    throw new Error("Нет сид-данных (одобренная компания, её пользователь, товары): выполните npm run db:reset");
  }

  const counterpartyExternalId = randomUUID();
  const extraOrderIds = [randomUUID(), randomUUID(), randomUUID()];
  let siteOrderId: string | null = null;
  let productsTouched = false;

  try {
    await setAvailability(true, 0);

    /* --- Проверка связи и авторизация --- */
    const ping = await onec(`${BASE}/api/1c/hs/exchange/ping`);
    check("ping: 200 и status=ok", ping.status === 200 && ping.body?.status === "ok" && ping.body?.["База"] === "УТ демо", `HTTP ${ping.status}`);
    check("ping: Content-Type application/json; charset=utf-8", (ping.headers.get("content-type") ?? "").toLowerCase() === "application/json; charset=utf-8", ping.headers.get("content-type") ?? "");

    const noAuth = await call(`${BASE}/api/1c/hs/exchange/ping`);
    check("без Basic-авторизации: 401 и WWW-Authenticate", noAuth.status === 401 && /^Basic/i.test(noAuth.headers.get("www-authenticate") ?? "") && odataErrorCode(noAuth) === "401", `HTTP ${noAuth.status}`);
    const badAuth = await call(`${ODATA}/Catalog_Номенклатура`, { headers: { Authorization: basic(onecUser, `${onecPassword}-wrong`) } });
    check("неверный пароль: 401 в формате odata.error", badAuth.status === 401 && odataErrorCode(badAuth) === "401", `HTTP ${badAuth.status}`);

    /* --- Сервисный документ и номенклатура --- */
    const service = await onec("/");
    const sets = values(service).map((entry) => entry.name);
    check("сервисный документ: три набора сущностей", service.status === 200 && ["Catalog_Номенклатура", "Catalog_Контрагенты", "Document_ЗаказКлиента"].every((name) => sets.includes(name)), JSON.stringify(sets));

    const top3 = await onec("/Catalog_Номенклатура?$top=3");
    const page2 = await onec("/Catalog_Номенклатура?$top=2&$skip=1");
    check("номенклатура: $top=3 возвращает 3 позиции", top3.status === 200 && values(top3).length === 3, `получено ${values(top3).length}`);
    check("номенклатура: $skip сдвигает выборку", values(page2).length === 2 && values(page2)[0]?.Ref_Key === values(top3)[1]?.Ref_Key);
    const sku = siteProducts[0].sku;
    const bySku = await onec(`/Catalog_Номенклатура?$filter=${encodeURIComponent(`Артикул eq '${sku}'`)}`);
    check("номенклатура: $filter=Артикул eq '…'", bySku.status === 200 && values(bySku).length === 1 && values(bySku)[0]?.["Артикул"] === sku, `получено ${values(bySku).length}`);
    const nomenclature = values(top3);

    const unknownSet = await onec("/Catalog_Склады");
    check("неизвестный набор сущностей: 404", unknownSet.status === 404 && odataErrorCode(unknownSet) === "404", `HTTP ${unknownSet.status}`);

    /* --- Контрагент --- */
    const counterpartyBody = {
      Description: "ООО «Дымовой тест»",
      ИНН: "7700000000",
      КПП: "770001001",
      ЮридическийАдрес: "г. Москва, ул. Тестовая, д. 1",
      Телефон: "+74950000000",
      Email: "smoke@altair-demo.com",
      ВнешнийИдентификатор: counterpartyExternalId,
    };
    const counterparty = await onec("/Catalog_Контрагенты", { method: "POST", body: counterpartyBody });
    const counterpartyRef = typeof counterparty.body?.Ref_Key === "string" ? counterparty.body.Ref_Key : "";
    check("создание контрагента: 201, Ref_Key и Code", counterparty.status === 201 && counterpartyRef.length === 36 && typeof counterparty.body?.Code === "string", `HTTP ${counterparty.status}`);
    const counterpartyAgain = await onec("/Catalog_Контрагенты", { method: "POST", body: counterpartyBody });
    check("повтор контрагента: 200 и тот же Ref_Key", counterpartyAgain.status === 200 && counterpartyAgain.body?.Ref_Key === counterpartyRef, `HTTP ${counterpartyAgain.status}`);
    const counterpartyList = await onec(`/Catalog_Контрагенты?$filter=${encodeURIComponent(`ВнешнийИдентификатор eq '${counterpartyExternalId}'`)}`);
    check("контрагент в справочнике в единственном экземпляре", values(counterpartyList).length === 1, `найдено ${values(counterpartyList).length}`);

    /* --- Тестовый заказ на сайте --- */
    const items = nomenclature.slice(0, 2).map((product, index) => {
      const price = Number(product["Цена"]);
      const qty = index + 2;
      return {
        LineNumber: index + 1,
        Номенклатура_Key: product.Ref_Key,
        Артикул: product["Артикул"],
        Наименование: product.Description,
        ЕдиницаИзмерения: product["ЕдиницаИзмерения"],
        Количество: qty,
        Цена: price,
        Сумма: Math.round(price * qty * 100) / 100,
      };
    });
    const total = Math.round(items.reduce((acc, item) => acc + item.Сумма, 0) * 100) / 100;
    const siteNumber = `ТЕСТ-${USER_AGENT.slice(-8)}`;
    const { data: siteOrder, error: siteOrderError } = await admin
      .from("orders")
      .insert({
        number: siteNumber,
        company_id: company.id,
        user_id: partner.id,
        status: "accepted",
        exchange_status: "synced",
        subtotal: total,
        discount_percent: 0,
        total,
        items_count: items.length,
        comment: "Дымовой тест обмена — запись удаляется автоматически",
      })
      .select("id")
      .single<{ id: string }>();
    if (siteOrderError) throw new Error(`Не удалось создать тестовый заказ: ${siteOrderError.message}`);
    siteOrderId = siteOrder.id;

    const orderBody = {
      Date: "2026-12-19T09:15:00",
      ВнешнийИдентификатор: siteOrderId,
      НомерНаСайте: siteNumber,
      Контрагент_Key: counterpartyRef,
      СуммаДокумента: total,
      Валюта: "RUB",
      АдресДоставки: "г. Казань, ул. Техническая, 21",
      ЖелаемаяДатаОтгрузки: "2026-12-22",
      Комментарий: "Дымовой тест",
      Товары: items,
    };

    /* --- Заказ: создание и идемпотентность --- */
    const created = await onec("/Document_ЗаказКлиента", { method: "POST", body: orderBody });
    const orderRef = typeof created.body?.Ref_Key === "string" ? created.body.Ref_Key : "";
    const orderNumber = typeof created.body?.Number === "string" ? created.body.Number : "";
    check("создание заказа: 201", created.status === 201, `HTTP ${created.status} ${JSON.stringify(created.body)}`);
    check("заказ: Ref_Key, номер АС00-…, статус «Новый»", orderRef.length === 36 && /^АС00-\d{6}$/.test(orderNumber) && created.body?.["Статус"] === "Новый" && created.body?.Posted === false, orderNumber);
    const repeatedOrder = await onec("/Document_ЗаказКлиента", { method: "POST", body: orderBody });
    check("идемпотентность: повтор → 200 и тот же Ref_Key", repeatedOrder.status === 200 && repeatedOrder.body?.Ref_Key === orderRef && repeatedOrder.body?.Number === orderNumber, `HTTP ${repeatedOrder.status}`);
    const { count: documents } = await admin.from("onec_orders").select("ref_key", { count: "exact", head: true }).eq("external_id", siteOrderId);
    check("идемпотентность: в базе 1С один документ", documents === 1, `документов: ${documents}`);
    const listed = await onec(`/Document_ЗаказКлиента?$filter=${encodeURIComponent(`ВнешнийИдентификатор eq '${siteOrderId}'`)}`);
    check("список заказов: документ найден по внешнему идентификатору", listed.status === 200 && values(listed).length === 1 && values(listed)[0]?.Ref_Key === orderRef);
    const single = await onec(`/${encodeURIComponent(`Document_ЗаказКлиента(guid'${orderRef}')`)}`);
    check("один заказ по (guid'…'): 200 и табличная часть", single.status === 200 && single.body?.Ref_Key === orderRef && Array.isArray(single.body?.["Товары"]) && (single.body["Товары"] as unknown[]).length === items.length, `HTTP ${single.status}`);
    const missing = await onec(`/${encodeURIComponent(`Document_ЗаказКлиента(guid'${UNKNOWN_UUID}')`)}`);
    check("несуществующий заказ: 404", missing.status === 404 && odataErrorCode(missing) === "404", `HTTP ${missing.status}`);

    /* --- Заказ: ошибки валидации --- */
    const emptyItems = await onec("/Document_ЗаказКлиента", { method: "POST", body: { ...orderBody, ВнешнийИдентификатор: extraOrderIds[0], Товары: [] } });
    check("пустые «Товары»: 400", emptyItems.status === 400 && odataErrorCode(emptyItems) === "400", `HTTP ${emptyItems.status}`);
    const wrongTotal = await onec("/Document_ЗаказКлиента", { method: "POST", body: { ...orderBody, ВнешнийИдентификатор: extraOrderIds[1], СуммаДокумента: total + 100 } });
    check("несходящаяся сумма: 400", wrongTotal.status === 400 && odataErrorCode(wrongTotal) === "400", `HTTP ${wrongTotal.status}`);
    const noCounterparty = await onec("/Document_ЗаказКлиента", { method: "POST", body: { ...orderBody, ВнешнийИдентификатор: extraOrderIds[2], Контрагент_Key: UNKNOWN_UUID } });
    check("нет контрагента: 400", noCounterparty.status === 400 && odataErrorCode(noCounterparty) === "400", `HTTP ${noCounterparty.status}`);
    const { count: rejectedDocuments } = await admin.from("onec_orders").select("ref_key", { count: "exact", head: true }).in("external_id", extraOrderIds);
    check("отклонённые запросы не создали документов", rejectedDocuments === 0, `документов: ${rejectedDocuments}`);

    /* --- Недоступность базы --- */
    await setAvailability(false, 0);
    const down = await onec(`${BASE}/api/1c/hs/exchange/ping`);
    check("база выключена: ping → 503 в формате odata.error", down.status === 503 && odataErrorCode(down) === "503", `HTTP ${down.status}`);
    const downOrder = await onec("/Document_ЗаказКлиента", { method: "POST", body: orderBody });
    check("база выключена: POST заказа → 503", downOrder.status === 503 && odataErrorCode(downOrder) === "503", `HTTP ${downOrder.status}`);
    const downNoAuth = await call(`${BASE}/api/1c/hs/exchange/ping`);
    check("база выключена: без авторизации по-прежнему 401", downNoAuth.status === 401, `HTTP ${downNoAuth.status}`);
    await setAvailability(true, 0);
    const up = await onec(`${BASE}/api/1c/hs/exchange/ping`);
    check("база включена: ping снова 200", up.status === 200 && up.body?.status === "ok", `HTTP ${up.status}`);

    /* --- Вебхук статуса заказа --- */
    const statusBody = {
      ВнешнийИдентификатор: siteOrderId,
      Ref_Key: orderRef,
      Number: orderNumber,
      Статус: "in_progress",
      Менеджер: "Дымовой Тест",
      Комментарий: "Заказ взят в работу",
    };
    const wrongSecret = await webhook("order-status", statusBody, `${webhookSecret}-wrong`);
    check("вебхук статуса: неверный секрет → 401", wrongSecret.status === 401, `HTTP ${wrongSecret.status}`);
    const noSecret = await webhook("order-status", statusBody, null);
    check("вебхук статуса: без секрета → 401", noSecret.status === 401, `HTTP ${noSecret.status}`);
    const { data: untouched } = await admin.from("orders").select("status").eq("id", siteOrderId).single<{ status: string }>();
    check("отклонённый вебхук не изменил заказ", untouched?.status === "accepted", untouched?.status ?? "");

    const accepted = await webhook("order-status", statusBody);
    check("вебхук статуса: 200", accepted.status === 200 && accepted.body?.["Результат"] === "ok", `HTTP ${accepted.status} ${JSON.stringify(accepted.body)}`);
    const { data: afterStatus } = await admin.from("orders").select("status, manager_name").eq("id", siteOrderId).single<{ status: string; manager_name: string | null }>();
    check("вебхук статуса: заказ обновлён (статус и менеджер)", afterStatus?.status === "in_progress" && afterStatus.manager_name === "Дымовой Тест", JSON.stringify(afterStatus));
    const { data: historyRow } = await admin.from("order_status_history").select("source, actor, comment").eq("order_id", siteOrderId).eq("status", "in_progress").maybeSingle<{ source: string; actor: string | null; comment: string | null }>();
    check("вебхук статуса: запись в истории (source 1c, actor = менеджер)", historyRow?.source === "1c" && historyRow.actor === "Дымовой Тест", JSON.stringify(historyRow));

    const duplicate = await webhook("order-status", statusBody);
    check("повтор вебхука: 200", duplicate.status === 200, `HTTP ${duplicate.status}`);
    check("повтор вебхука: без дубля в истории", (await historyCount(siteOrderId, "in_progress")) === 1);

    const badStatus = await webhook("order-status", { ...statusBody, Статус: "delivered" });
    check("вебхук статуса: неизвестный статус → 400", badStatus.status === 400, `HTTP ${badStatus.status}`);
    const unknownOrder = await webhook("order-status", { ...statusBody, ВнешнийИдентификатор: UNKNOWN_UUID });
    check("вебхук статуса: неизвестный заказ → 404", unknownOrder.status === 404, `HTTP ${unknownOrder.status}`);

    const shipped = await webhook("order-status", { ...statusBody, Статус: "shipped", Комментарий: "Заказ отгружен со склада" });
    const { data: afterShipped } = await admin.from("orders").select("status").eq("id", siteOrderId).single<{ status: string }>();
    check("вебхук статуса: следующий статус «Отгружен»", shipped.status === 200 && afterShipped?.status === "shipped", `HTTP ${shipped.status}`);

    const { data: inboundLogs } = await admin
      .from("exchange_log")
      .select("status, response_status, request_headers, entity_id")
      .eq("direction", "inbound")
      .eq("operation", "order.status")
      .eq("request_headers->>User-Agent", USER_AGENT)
      .returns<{ status: string; response_status: number; request_headers: Record<string, string> | null; entity_id: string | null }[]>();
    const logs = inboundLogs ?? [];
    check("журнал: записан каждый вызов вебхука, включая отклонённые", logs.length === 7 && logs.filter((log) => log.response_status === 401).length === 2 && logs.filter((log) => log.status === "success").length === 3, `записей: ${logs.length}`);
    check("журнал: секрет замаскирован", logs.every((log) => !log.request_headers?.["X-Exchange-Secret"] || log.request_headers["X-Exchange-Secret"] === "***"));

    /* --- Выгрузка каталога --- */
    const catalogBody = {
      Товары: [
        ...siteProducts.map((product, index) => ({
          Ref_Key: product.onec_ref,
          Артикул: product.sku,
          Цена: product.base_price + 11 + index,
          Остаток: product.stock + 7 + index,
        })),
        { Ref_Key: UNKNOWN_UUID, Артикул: "AS-XX-0000", Цена: 100, Остаток: 1 },
      ],
    };
    const catalogDenied = await webhook("catalog", catalogBody, "wrong-secret");
    check("выгрузка каталога: неверный секрет → 401", catalogDenied.status === 401, `HTTP ${catalogDenied.status}`);
    productsTouched = true;
    const catalog = await webhook("catalog", catalogBody);
    const notFound = Array.isArray(catalog.body?.["НеНайдено"]) ? (catalog.body["НеНайдено"] as unknown[]) : [];
    check("выгрузка каталога: 200, Обновлено=2, НеНайдено=[AS-XX-0000]", catalog.status === 200 && catalog.body?.["Обновлено"] === 2 && notFound.length === 1 && notFound[0] === "AS-XX-0000", `HTTP ${catalog.status} ${JSON.stringify(catalog.body)}`);
    const { data: updatedProducts } = await admin.from("products").select("id, base_price, stock, updated_at").in("id", siteProducts.map((product) => product.id)).returns<Pick<ProductSnapshot, "id" | "base_price" | "stock" | "updated_at">[]>();
    const applied = siteProducts.every((product, index) => {
      const row = updatedProducts?.find((candidate) => candidate.id === product.id);
      return row?.base_price === product.base_price + 11 + index && row.stock === product.stock + 7 + index && row.updated_at > product.updated_at;
    });
    check("выгрузка каталога: цены, остатки и updated_at товаров обновлены", applied, JSON.stringify(updatedProducts));
    const emptyCatalog = await webhook("catalog", { Товары: [] });
    check("выгрузка каталога: пустой список → 400", emptyCatalog.status === 400, `HTTP ${emptyCatalog.status}`);
  } finally {
    /* --- Уборка --- */
    const problems: string[] = [];
    try {
      await setAvailability(true, originalLatency);
    } catch (error) {
      problems.push(`onec_settings: ${error instanceof Error ? error.message : error}`);
    }
    if (productsTouched && !(await restoreProducts(siteProducts))) {
      problems.push("цены и остатки возвращены, но дата изменения двух товаров обновилась (нет права отключить триггер)");
    }
    const { error: logError } = await admin.from("exchange_log").delete().eq("request_headers->>User-Agent", USER_AGENT);
    if (logError) problems.push(`exchange_log: ${logError.message}`);
    const externalIds = [...extraOrderIds, ...(siteOrderId ? [siteOrderId] : [])];
    const { error: onecOrdersError } = await admin.from("onec_orders").delete().in("external_id", externalIds);
    if (onecOrdersError) problems.push(`onec_orders: ${onecOrdersError.message}`);
    const { error: counterpartyError } = await admin.from("onec_counterparties").delete().eq("external_id", counterpartyExternalId);
    if (counterpartyError) problems.push(`onec_counterparties: ${counterpartyError.message}`);
    if (siteOrderId) {
      const { error: orderError } = await admin.from("orders").delete().eq("id", siteOrderId);
      if (orderError) problems.push(`orders: ${orderError.message}`);
    }
    check("уборка: тестовые данные удалены, база 1С доступна", problems.length === 0, problems.join("; "));
  }

  console.log(`\nИтого: PASS ${passed}, FAIL ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error("✗ Дымовой тест прерван:", error instanceof Error ? error.message : error);
  await admin.from("onec_settings").update({ is_available: true }).eq("id", 1);
  process.exit(1);
});
