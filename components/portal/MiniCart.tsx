"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { useCart } from "@/components/portal/CartProvider";
import { formatCount, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Мини-корзина в верхней панели кабинета: число позиций и сумма по ценам партнёра. */
export function MiniCart() {
  const { totals } = useCart();
  const count = totals.itemsCount;
  const label =
    count > 0
      ? `Корзина: ${formatCount(count, ["позиция", "позиции", "позиций"])} на ${formatMoney(totals.total)}`
      : "Корзина пуста";

  return (
    <Link
      href="/portal/cart"
      aria-label={label}
      title={label}
      className={cn(
        "group flex h-10 items-center gap-4 rounded-lg border bg-card px-2.5 transition-colors outline-none hover:border-navy-100 hover:bg-navy-50 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-3",
      )}
    >
      <span className="relative flex">
        <ShoppingCart className="size-5 text-navy-900" aria-hidden="true" />
        {count > 0 ? (
          <span className="absolute -top-2 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-bold text-brand-foreground tabular">
            {count}
          </span>
        ) : null}
      </span>
      <span className="hidden flex-col leading-tight sm:flex">
        <span className="text-[11px] text-muted-foreground">
          {count > 0 ? formatCount(count, ["позиция", "позиции", "позиций"]) : "Корзина"}
        </span>
        <span className="text-sm font-semibold text-foreground tabular">
          {count > 0 ? formatMoney(totals.total) : "пусто"}
        </span>
      </span>
    </Link>
  );
}
