import { snapQtyToPack } from "@/lib/pricing";

/** Максимальное количество, которое можно заказать: остаток, округлённый вниз до целых упаковок. */
export function maxOrderableQty(stock: number, packSize: number): number {
  const pack = Math.max(1, Math.trunc(packSize) || 1);
  const safeStock = Math.max(0, Math.trunc(stock) || 0);
  return Math.floor(safeStock / pack) * pack;
}

/** Можно ли положить товар в корзину хотя бы одной упаковкой. */
export function canOrder(stock: number, packSize: number): boolean {
  return maxOrderableQty(stock, packSize) > 0;
}

/**
 * Приводит количество к кратности упаковки (вверх) и ограничивает остатком (вниз до целых упаковок).
 * 0 — товар недоступен для заказа.
 */
export function normalizeCartQty(qty: number, packSize: number, stock: number): number {
  const max = maxOrderableQty(stock, packSize);
  if (max === 0) return 0;
  return Math.min(snapQtyToPack(qty, packSize), max);
}
