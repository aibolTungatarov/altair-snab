"use client";

import { createContext, useCallback, useContext, useMemo, useOptimistic } from "react";

import { calcTotals, type Totals } from "@/lib/pricing";

export type CartStateLine = {
  qty: number;
  /** Цена партнёра за единицу. */
  price: number;
  /** РРЦ за единицу. */
  basePrice: number;
};

export type CartState = Record<string, CartStateLine>;

export type CartOptimisticAction =
  | { type: "add"; productId: string; qty: number; price: number; basePrice: number; max: number }
  | { type: "set"; productId: string; qty: number }
  | { type: "remove"; productId: string };

type CartContextValue = {
  lines: CartState;
  totals: Totals;
  discountPercent: number;
  qtyOf: (productId: string) => number;
  /** Оптимистичное изменение. Вызывать внутри startTransition вместе с Server Action. */
  apply: (action: CartOptimisticAction) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function reducer(state: CartState, action: CartOptimisticAction): CartState {
  switch (action.type) {
    case "add": {
      const current = state[action.productId]?.qty ?? 0;
      const qty = Math.min(current + action.qty, Math.max(action.max, current));
      return { ...state, [action.productId]: { qty, price: action.price, basePrice: action.basePrice } };
    }
    case "set": {
      const line = state[action.productId];
      if (!line) return state;
      return { ...state, [action.productId]: { ...line, qty: action.qty } };
    }
    case "remove": {
      const next = { ...state };
      delete next[action.productId];
      return next;
    }
  }
}

/** Состояние корзины для мини-корзины, каталога и страницы корзины с оптимистичными обновлениями. */
export function CartProvider({
  initial,
  discountPercent,
  children,
}: {
  initial: CartState;
  discountPercent: number;
  children: React.ReactNode;
}) {
  const [lines, applyOptimistic] = useOptimistic(initial, reducer);

  const totals = useMemo(
    () =>
      calcTotals(
        Object.values(lines).map((line) => ({ basePrice: line.basePrice, qty: line.qty })),
        discountPercent,
      ),
    [lines, discountPercent],
  );

  const qtyOf = useCallback((productId: string) => lines[productId]?.qty ?? 0, [lines]);

  const value = useMemo<CartContextValue>(
    () => ({ lines, totals, discountPercent, qtyOf, apply: applyOptimistic }),
    [lines, totals, discountPercent, qtyOf, applyOptimistic],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart вызывается вне CartProvider");
  return value;
}
