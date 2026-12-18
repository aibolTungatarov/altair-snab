import "server-only";

import { maxOrderableQty, normalizeCartQty } from "@/lib/cart/qty";
import { createClient } from "@/lib/supabase/server";

type ProductStock = { id: string; name: string; pack_size: number; stock: number };

export type AddOutcome = {
  productId: string;
  name: string | null;
  /** Итоговое количество в корзине (0 — не добавлен). */
  qty: number;
  /** Количество уменьшено до остатка. */
  limited: boolean;
  reason?: "not_found" | "out_of_stock" | "already_max";
};

/**
 * Добавляет товары в корзину пользователя (к имеющемуся количеству).
 * Пишет серверным клиентом от имени пользователя: RLS разрешает только свои строки.
 * Проверяет, что товар существует и активен (RLS отдаёт только активные), приводит количество
 * к кратности упаковки и ограничивает остатком.
 */
export async function addProductsToCart(
  userId: string,
  items: Array<{ productId: string; qty: number }>,
): Promise<AddOutcome[]> {
  if (items.length === 0) return [];
  const supabase = await createClient();
  const ids = [...new Set(items.map((item) => item.productId))];

  const [{ data: products, error: productsError }, { data: existing, error: cartError }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, pack_size, stock")
      .in("id", ids)
      .eq("is_active", true)
      .returns<ProductStock[]>(),
    supabase
      .from("cart_items")
      .select("product_id, qty")
      .eq("user_id", userId)
      .in("product_id", ids)
      .returns<Array<{ product_id: string; qty: number }>>(),
  ]);
  if (productsError || cartError) throw new Error("Не удалось проверить товары");

  const productById = new Map((products ?? []).map((p) => [p.id, p]));
  const inCart = new Map((existing ?? []).map((row) => [row.product_id, row.qty]));
  const requested = new Map<string, number>();
  for (const item of items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.qty);

  const outcomes: AddOutcome[] = [];
  const upserts: Array<{ user_id: string; product_id: string; qty: number; updated_at: string }> = [];
  const now = new Date().toISOString();

  for (const [productId, qty] of requested) {
    const product = productById.get(productId);
    if (!product) {
      outcomes.push({ productId, name: null, qty: 0, limited: false, reason: "not_found" });
      continue;
    }
    const max = maxOrderableQty(product.stock, product.pack_size);
    if (max === 0) {
      outcomes.push({ productId, name: product.name, qty: 0, limited: false, reason: "out_of_stock" });
      continue;
    }
    const current = inCart.get(productId) ?? 0;
    if (current >= max) {
      outcomes.push({ productId, name: product.name, qty: current, limited: true, reason: "already_max" });
      continue;
    }
    const wanted = current + Math.max(1, qty);
    const next = normalizeCartQty(wanted, product.pack_size, product.stock);
    outcomes.push({ productId, name: product.name, qty: next, limited: next < wanted });
    upserts.push({ user_id: userId, product_id: productId, qty: next, updated_at: now });
  }

  if (upserts.length > 0) {
    const { error } = await supabase.from("cart_items").upsert(upserts, { onConflict: "user_id,product_id" });
    if (error) throw new Error("Не удалось сохранить корзину");
  }
  return outcomes;
}
