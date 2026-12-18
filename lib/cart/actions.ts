"use server";

import { revalidatePath } from "next/cache";

import { getApprovedPartner } from "@/lib/auth";
import { addProductsToCart } from "@/lib/cart/mutations";
import { maxOrderableQty, normalizeCartQty } from "@/lib/cart/qty";
import { formatQty } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { cartQtySchema, uuidSchema } from "@/lib/validators";

const NO_ACCESS = "Сессия истекла или доступ к кабинету закрыт. Войдите снова.";

function refreshPortal() {
  revalidatePath("/portal", "layout");
}

/** Добавить товар в корзину (к имеющемуся количеству). */
export async function addToCartAction(productId: string, qty: number): Promise<ActionResult<{ qty: number }>> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };

  const parsed = cartQtySchema.safeParse({ productId, qty });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Проверьте количество" };

  try {
    const [outcome] = await addProductsToCart(user.id, [parsed.data]);
    refreshPortal();
    if (!outcome) return { ok: false, error: "Товар не найден или снят с продажи" };
    switch (outcome.reason) {
      case "not_found":
        return { ok: false, error: "Товар не найден или снят с продажи" };
      case "out_of_stock":
        return { ok: false, error: "Товара нет в наличии" };
      case "already_max":
        return { ok: false, error: "В корзине уже весь доступный остаток этого товара" };
    }
    return {
      ok: true,
      data: { qty: outcome.qty },
      message: outcome.limited
        ? `Добавлено с учётом остатка: в корзине ${formatQty(outcome.qty)}`
        : `Товар в корзине: ${formatQty(outcome.qty)}`,
    };
  } catch {
    return { ok: false, error: "Не удалось добавить товар. Попробуйте ещё раз." };
  }
}

/** Изменить количество строки корзины. Количество приводится к кратности упаковки и ограничивается остатком. */
export async function updateCartQtyAction(productId: string, qty: number): Promise<ActionResult<{ qty: number }>> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };

  const parsed = cartQtySchema.safeParse({ productId, qty });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Проверьте количество" };

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, pack_size, stock")
    .eq("id", parsed.data.productId)
    .eq("is_active", true)
    .maybeSingle<{ id: string; pack_size: number; stock: number }>();
  if (!product) return { ok: false, error: "Товар снят с продажи — удалите его из корзины" };
  if (maxOrderableQty(product.stock, product.pack_size) === 0) {
    return { ok: false, error: "Товара нет в наличии — удалите его из корзины" };
  }

  const next = normalizeCartQty(parsed.data.qty, product.pack_size, product.stock);
  const { data: updated, error } = await supabase
    .from("cart_items")
    .update({ qty: next, updated_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("product_id", product.id)
    .select("product_id");
  refreshPortal();
  if (error) return { ok: false, error: "Не удалось изменить количество. Попробуйте ещё раз." };
  if (!updated || updated.length === 0) return { ok: false, error: "Товара уже нет в корзине" };

  const message =
    next < parsed.data.qty
      ? `Количество ограничено остатком: ${formatQty(next)}`
      : next !== parsed.data.qty
        ? `Количество округлено до упаковки: ${formatQty(next)}`
        : undefined;
  return { ok: true, data: { qty: next }, message };
}

/** Удалить строку из корзины. */
export async function removeFromCartAction(productId: string): Promise<ActionResult> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };
  if (!uuidSchema.safeParse(productId).success) return { ok: false, error: "Некорректный товар" };

  const supabase = await createClient();
  const { error } = await supabase.from("cart_items").delete().eq("user_id", user.id).eq("product_id", productId);
  refreshPortal();
  if (error) return { ok: false, error: "Не удалось удалить товар. Попробуйте ещё раз." };
  return { ok: true, message: "Товар удалён из корзины" };
}
