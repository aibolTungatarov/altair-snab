"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/portal/CartProvider";
import { QtyStepper } from "@/components/portal/QtyStepper";
import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/lib/cart/actions";
import { maxOrderableQty } from "@/lib/cart/qty";
import { formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AddToCartProduct = {
  id: string;
  name: string;
  unit: string;
  pack_size: number;
  stock: number;
  base_price: number;
  price: number;
};

/** Количество с шагом упаковки + «В корзину» с оптимистичным обновлением мини-корзины. */
export function AddToCart({
  product,
  layout = "row",
  className,
}: {
  product: AddToCartProduct;
  /** row — в строку (таблица), stack — во всю ширину (карточки). */
  layout?: "row" | "stack";
  className?: string;
}) {
  const cart = useCart();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const pack = Math.max(1, product.pack_size);
  const inCart = cart.qtyOf(product.id);
  const max = maxOrderableQty(product.stock, pack);
  const available = Math.max(0, max - inCart);
  const [qty, setQty] = useState(pack);
  const effectiveQty = Math.min(qty, Math.max(available, pack));

  if (max === 0) {
    return (
      <div className={cn("flex items-center", layout === "stack" ? "w-full" : "justify-end", className)}>
        <Button variant="outline" size="sm" disabled className={cn(layout === "stack" && "w-full")}>
          Нет в наличии
        </Button>
      </div>
    );
  }

  function add() {
    const amount = effectiveQty;
    startTransition(async () => {
      cart.apply({
        type: "add",
        productId: product.id,
        qty: amount,
        price: product.price,
        basePrice: product.base_price,
        max,
      });
      const result = await addToCartAction(product.id, amount);
      if (result.ok) {
        toast.success(result.message ?? "Товар добавлен в корзину", {
          description: product.name,
          action: { label: "В корзину", onClick: () => router.push("/portal/cart") },
        });
        setQty(pack);
      } else {
        toast.error(result.error);
      }
    });
  }

  const full = available === 0;

  return (
    <div
      className={cn(
        "flex gap-2",
        layout === "stack" ? "w-full flex-col" : "items-center justify-end",
        className,
      )}
    >
      <div className={cn("flex items-center gap-2", layout === "stack" && "w-full")}>
        <QtyStepper
          value={effectiveQty}
          step={pack}
          max={Math.max(available, pack)}
          onChange={setQty}
          disabled={isPending || full}
          size="sm"
          label={`Количество: ${product.name}`}
          className={layout === "stack" ? "flex-1" : "w-[112px]"}
        />
        <Button
          type="button"
          variant={full ? "outline" : "brand"}
          size="sm"
          onClick={add}
          disabled={isPending || full}
          aria-label={`Добавить в корзину: ${product.name}`}
          className={cn(layout === "stack" ? "flex-1" : "w-[112px]")}
        >
          {isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : full ? (
            <Check aria-hidden="true" />
          ) : (
            <ShoppingCart aria-hidden="true" />
          )}
          {full ? "Весь остаток" : "В корзину"}
        </Button>
      </div>
      {layout === "stack" && inCart > 0 ? (
        <Link href="/portal/cart" className="text-xs font-medium text-success hover:underline">
          В корзине: {formatQty(inCart, product.unit)}
        </Link>
      ) : null}
    </div>
  );
}

/** Пометка «В корзине: N» для строки таблицы (учитывает оптимистичные изменения). */
export function InCartBadge({ productId, unit }: { productId: string; unit: string }) {
  const qty = useCart().qtyOf(productId);
  if (qty <= 0) return null;
  return (
    <Link
      href="/portal/cart"
      className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success hover:underline"
    >
      <Check className="size-3" aria-hidden="true" />В корзине: {formatQty(qty, unit)}
    </Link>
  );
}
