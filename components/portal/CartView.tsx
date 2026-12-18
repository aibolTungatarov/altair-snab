"use client";

import { useTransition } from "react";
import Link from "next/link";
import { PackageX, ShoppingCart, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/portal/CartProvider";
import { CheckoutForm } from "@/components/portal/CheckoutForm";
import { QtyStepper } from "@/components/portal/QtyStepper";
import { StockLabel } from "@/components/portal/StockLabel";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { ProductImage } from "@/components/shared/ProductImage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { removeFromCartAction, updateCartQtyAction } from "@/lib/cart/actions";
import { maxOrderableQty } from "@/lib/cart/qty";
import type { CartLine } from "@/lib/cart/queries";
import { formatCount, formatPercent, formatQty } from "@/lib/format";
import { lineSum } from "@/lib/pricing";

function CartRow({ line }: { line: CartLine & { product: NonNullable<CartLine["product"]> } }) {
  const cart = useCart();
  const [isPending, startTransition] = useTransition();
  const { product } = line;
  const qty = cart.qtyOf(product.id);
  const pack = Math.max(1, product.pack_size);
  const max = maxOrderableQty(product.stock, pack);
  const exceeds = qty > product.stock;

  function setQty(next: number) {
    startTransition(async () => {
      cart.apply({ type: "set", productId: product.id, qty: next });
      const result = await updateCartQtyAction(product.id, next);
      if (!result.ok) toast.error(result.error);
      else if (result.message) toast.info(result.message);
    });
  }

  function remove() {
    startTransition(async () => {
      cart.apply({ type: "remove", productId: product.id });
      const result = await removeFromCartAction(product.id);
      if (result.ok) toast.success(result.message ?? "Товар удалён из корзины", { description: product.name });
      else toast.error(result.error);
    });
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <ProductImage size="sm" categorySlug={product.category?.slug} name={product.name} />
        <div className="min-w-0">
          <p className="leading-snug font-medium text-foreground">{product.name}</p>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{product.sku}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              <Money value={line.price} decimals className="font-medium text-foreground" /> за {product.unit}
            </span>
            {pack > 1 ? <span>Упаковка {formatQty(pack, product.unit)}</span> : null}
            <StockLabel stock={product.stock} packSize={pack} unit={product.unit} className="text-xs" />
          </div>
          {exceeds ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-warning">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
              {max > 0
                ? `На складе только ${formatQty(product.stock, product.unit)}`
                : "Товар закончился на складе"}
              <button
                type="button"
                className="text-link underline-offset-2 hover:underline"
                onClick={() => (max > 0 ? setQty(max) : remove())}
                disabled={isPending}
              >
                {max > 0 ? "Уменьшить до остатка" : "Удалить"}
              </button>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <QtyStepper
          value={qty}
          step={pack}
          max={Math.max(max, qty)}
          onChange={(next) => setQty(Math.min(next, Math.max(max, pack)))}
          disabled={isPending || max === 0}
          label={`Количество: ${product.name}`}
          className="w-[128px]"
        />
        <div className="w-[120px] text-right">
          <Money value={lineSum(line.price, qty)} decimals className="font-semibold text-foreground" />
          <p className="text-xs text-muted-foreground">
            <Money value={lineSum(product.base_price, qty)} strike muted decimals />
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={remove}
          disabled={isPending}
          aria-label={`Удалить из корзины: ${product.name}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

function InactiveRow({ line }: { line: CartLine }) {
  const [isPending, startTransition] = useTransition();
  return (
    <li className="flex items-center gap-3 bg-muted/40 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <PackageX className="size-5" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">
        Товар снят с продажи и не попадёт в заказ ({formatQty(line.qty)})
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await removeFromCartAction(line.productId);
            if (!result.ok) toast.error(result.error);
          })
        }
      >
        Удалить
      </Button>
    </li>
  );
}

/** Корзина: строки с количеством, итоги и оформление заказа. */
export function CartView({
  lines,
  defaultAddress,
  minDate,
}: {
  lines: CartLine[];
  defaultAddress: string;
  minDate: string;
}) {
  const cart = useCart();
  const active = lines.filter(
    (line): line is CartLine & { product: NonNullable<CartLine["product"]> } =>
      Boolean(line.product) && cart.qtyOf(line.productId) > 0,
  );
  const inactive = lines.filter((line) => !line.product);
  // Есть несохранённое оптимистичное изменение — оформление ждёт ответа сервера.
  const busy = lines.some((line) => line.product && line.qty !== cart.qtyOf(line.productId));
  const overStock = active.filter((line) => cart.qtyOf(line.productId) > line.product.stock);

  if (active.length === 0 && inactive.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Корзина пуста"
        description="Добавьте товары из каталога — цены уже с вашей скидкой."
        action={
          <Button asChild variant="brand">
            <Link href="/portal/catalog">Перейти в каталог</Link>
          </Button>
        }
      />
    );
  }

  const { totals, discountPercent } = cart;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-4">
        {overStock.length > 0 ? (
          <Alert className="border-warning/30 bg-warning-soft text-warning">
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>Количество больше остатка на складе</AlertTitle>
            <AlertDescription className="text-warning/90">
              {overStock.length === 1
                ? "По одной позиции заказано больше, чем есть на складе."
                : `По ${overStock.length} позициям заказано больше, чем есть на складе.`}{" "}
              Уменьшите количество — иначе менеджеру придётся согласовывать сроки поставки.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-medium">{formatCount(active.length, ["позиция", "позиции", "позиций"])}</p>
            <Link href="/portal/catalog" className="text-sm font-medium text-link hover:underline">
              Добавить товары
            </Link>
          </div>
          <ul className="divide-y">
            {active.map((line) => (
              <CartRow key={line.productId} line={line} />
            ))}
            {inactive.map((line) => (
              <InactiveRow key={line.productId} line={line} />
            ))}
          </ul>
        </div>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <section className="rounded-xl border bg-card p-5" aria-labelledby="cart-totals">
          <h2 id="cart-totals" className="text-base font-semibold">
            Итого
          </h2>
          <dl className="mt-4 flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Сумма по РРЦ</dt>
              <dd>
                <Money value={totals.subtotal} decimals />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Скидка {formatPercent(discountPercent)}</dt>
              <dd className="text-success">
                −<Money value={totals.discountAmount} decimals />
              </dd>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-3">
              <dt className="font-medium">К оплате</dt>
              <dd>
                <Money value={totals.total} decimals className="font-heading text-2xl font-extrabold text-foreground" />
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border bg-card p-5" aria-labelledby="checkout-title">
          <h2 id="checkout-title" className="mb-4 text-base font-semibold">
            Оформление заказа
          </h2>
          <CheckoutForm
            defaultAddress={defaultAddress}
            minDate={minDate}
            disabled={active.length === 0}
            busy={busy}
          />
        </section>
      </aside>
    </div>
  );
}
