import "server-only";

import { cache } from "react";

import { calcTotals, lineSum, partnerPrice, type Totals } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

export type CartProduct = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  unit: string;
  pack_size: number;
  base_price: number;
  stock: number;
  category: { slug: string; name: string } | null;
};

export type CartLine = {
  productId: string;
  qty: number;
  /** null — товар снят с продажи (RLS не отдаёт неактивные товары) и в заказ не попадёт. */
  product: CartProduct | null;
  /** Цена партнёра за единицу. */
  price: number;
  /** Сумма строки по ценам партнёра. */
  sum: number;
  /** Количество больше текущего остатка. */
  exceedsStock: boolean;
};

export type Cart = {
  lines: CartLine[];
  totals: Totals;
  discountPercent: number;
};

type CartRow = {
  product_id: string;
  qty: number;
  updated_at: string;
  product: CartProduct | null;
};

/** Корзина текущего пользователя (серверный клиент, RLS — только свои строки). Кэш на запрос. */
export const getCart = cache(async (userId: string, discountPercent: number): Promise<Cart> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cart_items")
    .select(
      "product_id, qty, updated_at, product:products(id, sku, slug, name, unit, pack_size, base_price, stock, category:categories(slug, name))",
    )
    .eq("user_id", userId)
    .order("updated_at", { ascending: true })
    .returns<CartRow[]>();

  if (error) throw new Error("Не удалось загрузить корзину");

  const lines: CartLine[] = (data ?? []).map((row) => {
    const product = row.product;
    const price = product ? partnerPrice(product.base_price, discountPercent) : 0;
    return {
      productId: row.product_id,
      qty: row.qty,
      product,
      price,
      sum: product ? lineSum(price, row.qty) : 0,
      exceedsStock: product ? row.qty > product.stock : false,
    };
  });

  const active = lines.filter((line) => line.product);
  const totals = calcTotals(
    active.map((line) => ({ basePrice: line.product!.base_price, qty: line.qty })),
    discountPercent,
  );

  return { lines, totals, discountPercent };
});
