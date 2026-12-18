/* Расчёт цен партнёра. Формулы совпадают с create_order_from_cart в БД (SPEC §5). */

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Цена партнёра: round(base_price * (1 - discount/100), 2). */
export function partnerPrice(basePrice: number, discountPercent: number): number {
  const discount = Math.min(Math.max(Number(discountPercent) || 0, 0), 100);
  return round2(Number(basePrice) * (1 - discount / 100));
}

export function lineSum(price: number, qty: number): number {
  return round2(price * qty);
}

export type PricedLine = { basePrice: number; qty: number };

export type Totals = {
  /** Сумма по РРЦ */
  subtotal: number;
  /** Сумма к оплате по ценам партнёра */
  total: number;
  /** Экономия партнёра */
  discountAmount: number;
  /** Количество позиций (строк) */
  itemsCount: number;
  /** Суммарное количество единиц */
  unitsCount: number;
};

export function calcTotals(lines: PricedLine[], discountPercent: number): Totals {
  let subtotal = 0;
  let total = 0;
  let unitsCount = 0;
  for (const line of lines) {
    subtotal += lineSum(Number(line.basePrice), line.qty);
    total += lineSum(partnerPrice(line.basePrice, discountPercent), line.qty);
    unitsCount += line.qty;
  }
  subtotal = round2(subtotal);
  total = round2(total);
  return {
    subtotal,
    total,
    discountAmount: round2(subtotal - total),
    itemsCount: lines.length,
    unitsCount,
  };
}

/** Приводит количество к кратности упаковки (вверх), минимум — одна упаковка. */
export function snapQtyToPack(qty: number, packSize: number): number {
  const pack = Math.max(1, Math.trunc(packSize) || 1);
  const safe = Math.max(1, Math.trunc(qty) || 1);
  return Math.ceil(safe / pack) * pack;
}

export type StockLevel = "none" | "low" | "ok";

/** Уровень остатка для подписи «Нет в наличии / Мало / В наличии». */
export function stockLevel(stock: number, packSize = 1): StockLevel {
  if (stock <= 0) return "none";
  if (stock < Math.max(10, packSize * 3)) return "low";
  return "ok";
}

export const STOCK_LEVEL_LABELS: Record<StockLevel, string> = {
  none: "Нет в наличии",
  low: "Мало",
  ok: "В наличии",
};
