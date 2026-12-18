import { CURRENCY, ONEC_ORDER_STATUS_META } from "@/lib/constants";
import { formatOneCDate } from "@/lib/format";
import type { OnecCounterparty, OnecOrder, OnecProduct } from "@/lib/types";

/* Представление объектов «базы 1С» в формате стандартного OData-интерфейса 1С:Предприятие 8.3. */

export const ODATA_ROOT = "/odata/standard.odata";
export const BASE_NAME = "УТ демо";
export const BASE_VERSION = "11.5";

export const ENTITY_SETS = ["Catalog_Номенклатура", "Catalog_Контрагенты", "Document_ЗаказКлиента"] as const;
export type EntitySet = (typeof ENTITY_SETS)[number];

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const UNAVAILABLE_MESSAGE = "База 1С недоступна: выполняется регламентное обновление";

export function odataError(code: number, message: string) {
  return { "odata.error": { code: String(code), message: { lang: "ru", value: message } } };
}

export function metadataUrl(origin: string, set: EntitySet, single = false): string {
  return `${origin}/api/1c${ODATA_ROOT}/$metadata#${set}${single ? "/@Element" : ""}`;
}

export function productEntity(row: OnecProduct) {
  return {
    Ref_Key: row.ref_key,
    DeletionMark: false,
    Description: row.description,
    Артикул: row.sku,
    ЕдиницаИзмерения: row.unit,
    Цена: row.price,
    Остаток: row.stock,
    ДатаИзменения: formatOneCDate(row.updated_at),
  };
}

export function counterpartyEntity(row: OnecCounterparty) {
  return {
    Ref_Key: row.ref_key,
    DeletionMark: false,
    Code: row.code,
    Description: row.description,
    ИНН: row.inn ?? "",
    КПП: row.kpp ?? "",
    ЮридическийАдрес: row.legal_address ?? "",
    Телефон: row.phone ?? "",
    Email: row.email ?? "",
    ВнешнийИдентификатор: row.external_id,
    ДатаСоздания: formatOneCDate(row.created_at),
  };
}

export function orderEntity(row: OnecOrder) {
  return {
    Ref_Key: row.ref_key,
    DeletionMark: false,
    Number: row.number,
    Date: formatOneCDate(row.date),
    Posted: row.status !== "new" && row.status !== "cancelled",
    Статус: ONEC_ORDER_STATUS_META[row.status].label,
    Менеджер: row.manager,
    ВнешнийИдентификатор: row.external_id,
    НомерНаСайте: row.site_number,
    Контрагент_Key: row.counterparty_key,
    СуммаДокумента: row.total,
    Валюта: CURRENCY.code,
    АдресДоставки: row.delivery_address ?? "",
    Комментарий: row.comment ?? "",
    Товары: row.items,
  };
}
