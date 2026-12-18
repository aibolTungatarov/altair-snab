"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { getUserWithRole } from "@/lib/auth";
import { ONEC_ORDER_STATUS_META } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { EXPORT_MARK_COOKIE, isChangedSinceExport } from "@/lib/onec/catalog";
import { MAX_LATENCY_MS, onecDb } from "@/lib/onec/db";
import { UUID_PATTERN } from "@/lib/onec/odata";
import { commandAllowed, isOrderCommand, isReportableStatus, ORDER_COMMANDS } from "@/lib/onec/orders";
import { callSite } from "@/lib/onec/site";
import type { ActionResult, OnecOrder, OnecProduct } from "@/lib/types";

/*
 * Действия менеджера в эмуляторе 1С (SPEC §7.5). Меняют только таблицы onec_*;
 * на сайт изменения уходят по HTTP через /api/exchange/1c/*.
 */

const FORBIDDEN: ActionResult<never> = { ok: false, error: "Недостаточно прав: войдите как менеджер или администратор" };
const POSITION_FORMS: [string, string, string] = ["позиция", "позиции", "позиций"];

type OrderForStatus = Pick<OnecOrder, "ref_key" | "number" | "external_id" | "status" | "manager">;

async function reportStatus(order: OrderForStatus, comment: string) {
  return callSite("/api/exchange/1c/order-status", {
    ВнешнийИдентификатор: order.external_id,
    Ref_Key: order.ref_key,
    Number: order.number,
    Статус: order.status,
    Менеджер: order.manager ?? "",
    Комментарий: comment,
  });
}

function revalidateOrder(ref: string) {
  revalidatePath("/1c");
  revalidatePath(`/1c/orders/${ref}`);
}

/** Команды документа: «Взять в работу», «Отгрузить», «Закрыть», «Отменить». */
export async function runOrderCommandAction(ref: string, command: string): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;
  if (!UUID_PATTERN.test(ref) || !isOrderCommand(command)) return { ok: false, error: "Некорректная команда" };

  const db = onecDb();
  const { data: order } = await db
    .from("onec_orders")
    .select("ref_key, number, external_id, status, manager")
    .eq("ref_key", ref)
    .maybeSingle<OrderForStatus>();
  if (!order) return { ok: false, error: "Документ не найден" };

  const meta = ORDER_COMMANDS[command];
  if (!commandAllowed(command, order.status)) {
    return {
      ok: false,
      error: `Команда «${meta.label}» недоступна: документ в статусе «${ONEC_ORDER_STATUS_META[order.status].label}»`,
    };
  }

  const { data: updated, error } = await db
    .from("onec_orders")
    .update({ status: meta.to, manager: user.profile.full_name })
    .eq("ref_key", ref)
    .eq("status", order.status)
    .select("ref_key, number, external_id, status, manager")
    .returns<OrderForStatus[]>();
  if (error) return { ok: false, error: "Не удалось записать документ" };
  if (!updated || updated.length === 0) {
    revalidateOrder(ref);
    return { ok: false, error: "Документ уже изменён другим пользователем — данные обновлены" };
  }

  const sent = await reportStatus(updated[0], meta.comment);
  revalidateOrder(ref);
  if (!sent.ok) {
    return {
      ok: false,
      error: `Документ ${order.number} записан, но статус не передан на сайт. ${sent.error ?? ""}`.trim(),
    };
  }
  return { ok: true, message: `Статус передан на сайт: «${ONEC_ORDER_STATUS_META[meta.to].label}»` };
}

/** Повторная передача текущего статуса документа на сайт (если вебхук не дошёл). */
export async function resendOrderStatusAction(ref: string): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;
  if (!UUID_PATTERN.test(ref)) return { ok: false, error: "Некорректная ссылка на документ" };

  const { data: order } = await onecDb()
    .from("onec_orders")
    .select("ref_key, number, external_id, status, manager")
    .eq("ref_key", ref)
    .maybeSingle<OrderForStatus>();
  if (!order) return { ok: false, error: "Документ не найден" };
  if (!isReportableStatus(order.status)) {
    return { ok: false, error: "Новый документ ещё не обработан — передавать на сайт нечего" };
  }

  const sent = await reportStatus(order, "Статус передан повторно");
  if (!sent.ok) return { ok: false, error: `Статус не передан на сайт. ${sent.error ?? ""}`.trim() };
  return {
    ok: true,
    message:
      sent.body?.["Повтор"] === true
        ? "Сайт уже знает этот статус — изменений нет"
        : `Статус передан на сайт: «${ONEC_ORDER_STATUS_META[order.status].label}»`,
  };
}

/** Отметка «выгружено по состоянию на …» хранится в cookie: позиции, изменённые позже, считаются невыгруженными. */
async function ensureExportMark(): Promise<void> {
  const store = await cookies();
  if (store.get(EXPORT_MARK_COOKIE)?.value) return;
  const { data } = await onecDb()
    .from("onec_products")
    .select("updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ updated_at: string }>();
  if (data) await setExportMark(data.updated_at);
}

async function setExportMark(value: string): Promise<void> {
  const store = await cookies();
  store.set(EXPORT_MARK_COOKIE, value, {
    path: "/1c",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** Правка цены и остатка в строке справочника «Номенклатура». */
export async function updateProductAction(ref: string, price: number, stock: number): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;
  if (!UUID_PATTERN.test(ref)) return { ok: false, error: "Некорректная ссылка на номенклатуру" };
  if (!Number.isFinite(price) || price <= 0 || price > 9_999_999) {
    return { ok: false, error: "Цена должна быть больше нуля и не превышать 9 999 999" };
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) {
    return { ok: false, error: "Остаток — целое число от 0 до 1 000 000" };
  }

  await ensureExportMark();
  const { data, error } = await onecDb()
    .from("onec_products")
    .update({ price: Math.round(price * 100) / 100, stock })
    .eq("ref_key", ref)
    .select("sku")
    .returns<{ sku: string }[]>();
  if (error) return { ok: false, error: "Не удалось записать номенклатуру" };
  if (!data || data.length === 0) return { ok: false, error: "Номенклатура не найдена" };

  revalidatePath("/1c/products");
  return { ok: true, message: `${data[0].sku}: цена и остаток записаны` };
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function simulatePrice(price: number): number {
  const factor = 1 + (randomInt(20, 90) / 1000) * (Math.random() < 0.65 ? 1 : -1);
  const next = price * factor;
  const rounded = next >= 1000 ? Math.round(next / 10) * 10 : next >= 100 ? Math.round(next) : Math.round(next * 10) / 10;
  return Math.max(rounded === price ? rounded + (price >= 1000 ? 10 : 1) : rounded, 1);
}

function simulateStock(stock: number): number {
  const base = Math.max(stock, 20);
  const next = stock + randomInt(-Math.round(base * 0.4), Math.round(base * 0.6));
  return Math.max(next === stock ? stock + 5 : next, 0);
}

/** «Смоделировать изменения»: случайно меняет цену и остаток у 5–8 позиций. */
export async function simulateChangesAction(): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;

  const db = onecDb();
  const { data: products } = await db.from("onec_products").select("ref_key, price, stock").returns<
    Pick<OnecProduct, "ref_key" | "price" | "stock">[]
  >();
  if (!products || products.length === 0) return { ok: false, error: "Справочник «Номенклатура» пуст" };

  await ensureExportMark();
  const count = Math.min(randomInt(5, 8), products.length);
  const picked = [...products].sort(() => Math.random() - 0.5).slice(0, count);
  const results = await Promise.all(
    picked.map((product) =>
      db
        .from("onec_products")
        .update({ price: simulatePrice(product.price), stock: simulateStock(product.stock) })
        .eq("ref_key", product.ref_key),
    ),
  );
  revalidatePath("/1c/products");
  if (results.some((result) => result.error)) return { ok: false, error: "Не удалось записать часть изменений" };
  return {
    ok: true,
    message: `Изменены цены и остатки: ${formatCount(count, POSITION_FORMS)}. Выгрузите их на сайт`,
  };
}

/** «Выгрузить цены и остатки на сайт»: изменённые позиции, а если таких нет — весь справочник. */
export async function exportCatalogAction(): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;

  const { data: products, error } = await onecDb()
    .from("onec_products")
    .select("ref_key, sku, price, stock, updated_at")
    .order("sku")
    .returns<Pick<OnecProduct, "ref_key" | "sku" | "price" | "stock" | "updated_at">[]>();
  if (error) return { ok: false, error: "Не удалось прочитать номенклатуру" };
  if (!products || products.length === 0) return { ok: false, error: "Справочник «Номенклатура» пуст" };

  const mark = (await cookies()).get(EXPORT_MARK_COOKIE)?.value ?? null;
  const changed = products.filter((product) => isChangedSinceExport(product.updated_at, mark));
  const batch = changed.length > 0 ? changed : products;

  const sent = await callSite("/api/exchange/1c/catalog", {
    Товары: batch.map((product) => ({
      Ref_Key: product.ref_key,
      Артикул: product.sku,
      Цена: product.price,
      Остаток: product.stock,
    })),
  });
  if (!sent.ok) return { ok: false, error: `Выгрузка не выполнена. ${sent.error ?? ""}`.trim() };

  const latest = products.reduce((max, product) => (product.updated_at > max ? product.updated_at : max), products[0].updated_at);
  await setExportMark(latest);
  revalidatePath("/1c/products");

  const updated = typeof sent.body?.["Обновлено"] === "number" ? sent.body["Обновлено"] : batch.length;
  const missing = Array.isArray(sent.body?.["НеНайдено"]) ? sent.body["НеНайдено"].length : 0;
  return {
    ok: true,
    message:
      `Выгружено на сайт: ${formatCount(updated, POSITION_FORMS)}` +
      (changed.length === 0 ? " (полная выгрузка)" : "") +
      (missing > 0 ? `. Не найдено на сайте: ${missing}` : ""),
  };
}

/** «Доступность базы»: переключатель и задержка ответа API. */
export async function saveSettingsAction(input: { isAvailable: boolean; latencyMs: number }): Promise<ActionResult> {
  const user = await getUserWithRole("admin", "manager");
  if (!user) return FORBIDDEN;
  if (typeof input?.isAvailable !== "boolean") return { ok: false, error: "Некорректные настройки" };
  if (!Number.isInteger(input.latencyMs) || input.latencyMs < 0 || input.latencyMs > MAX_LATENCY_MS) {
    return { ok: false, error: `Задержка — целое число от 0 до ${MAX_LATENCY_MS} мс` };
  }

  const { error } = await onecDb()
    .from("onec_settings")
    .upsert({ id: 1, is_available: input.isAvailable, latency_ms: input.latencyMs }, { onConflict: "id" });
  if (error) return { ok: false, error: "Не удалось записать настройки" };

  revalidatePath("/1c", "layout");
  return {
    ok: true,
    message: input.isAvailable
      ? "Настройки записаны: база доступна"
      : "Настройки записаны: база недоступна, API отвечает 503",
  };
}
