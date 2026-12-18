import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Package, Percent, ShoppingCart, Truck } from "lucide-react";

import { RepeatOrderButton } from "@/components/portal/OrderActions";
import { OrdersList } from "@/components/portal/OrdersList";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { requireApprovedPartner } from "@/lib/auth";
import { getCart } from "@/lib/cart/queries";
import { ORDER_ACTIVE_STATUSES, TIMEZONE } from "@/lib/constants";
import { formatCount, formatDate, formatPercent } from "@/lib/format";
import { listOrders } from "@/lib/orders/queries";

export const metadata: Metadata = { title: "Сводка" };

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("ru-RU", { hour: "numeric", hourCycle: "h23", timeZone: TIMEZONE }).format(new Date()),
  );
  if (hour >= 5 && hour < 12) return "Доброе утро";
  if (hour >= 12 && hour < 18) return "Добрый день";
  return "Добрый вечер";
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: typeof Package;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
        <span
          className={
            accent
              ? "flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand-hover"
              : "flex size-8 items-center justify-center rounded-lg bg-navy-50 text-navy-800"
          }
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </div>
      <p className="mt-3 truncate font-heading text-xl font-extrabold text-foreground tabular sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{hint}</p> : null}
    </div>
  );
}

export default async function PortalDashboardPage() {
  const user = await requireApprovedPartner();
  const [recent, active, cart] = await Promise.all([
    listOrders(user.company.id, { limit: 5 }),
    listOrders(user.company.id, { statuses: ORDER_ACTIVE_STATUSES }),
    getCart(user.id, user.company.discount_percent),
  ]);
  const activeSum = active.reduce((sum, order) => sum + Number(order.total), 0);
  const lastOrder = recent[0] ?? null;

  return (
    <div className="flex flex-col gap-8">
      <section className="relative overflow-hidden rounded-2xl bg-navy-900 p-6 text-white sm:p-8">
        <span className="absolute -top-16 -right-16 size-56 rounded-full bg-white/5" aria-hidden="true" />
        <span className="absolute -right-4 -bottom-24 size-56 rounded-full bg-brand/15" aria-hidden="true" />
        <div className="relative">
          <p className="text-sm text-white/70">{user.company.name}</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            {greeting()}, {user.profile.full_name}!
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/80">
            Цены в каталоге уже со скидкой {formatPercent(user.company.discount_percent)}. Заказ уходит в 1С сразу
            после отправки, а статусы обновляются здесь автоматически.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="brand" size="lg">
              <Link href="/portal/catalog">
                <Package aria-hidden="true" />
                Открыть каталог
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <Link href="/portal/cart">
                <ShoppingCart aria-hidden="true" />
                Корзина{cart.totals.itemsCount > 0 ? ` · ${cart.totals.itemsCount}` : ""}
              </Link>
            </Button>
            {lastOrder ? (
              <RepeatOrderButton
                orderId={lastOrder.id}
                label="Повторить последний заказ"
                className="h-10 border-white/25 bg-white/10 px-6 text-white hover:bg-white/20 hover:text-white"
              />
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Показатели">
        <StatCard
          icon={Percent}
          label="Ваша скидка"
          value={formatPercent(user.company.discount_percent)}
          hint="от рекомендованной цены"
          accent
        />
        <StatCard
          icon={Truck}
          label="Заказы в работе"
          value={active.length}
          hint={active.length > 0 ? <>на сумму <Money value={activeSum} /></> : "активных заказов нет"}
        />
        <StatCard
          icon={ShoppingCart}
          label="В корзине"
          value={<Money value={cart.totals.total} />}
          hint={
            cart.totals.itemsCount > 0
              ? formatCount(cart.totals.itemsCount, ["позиция", "позиции", "позиций"])
              : "корзина пуста"
          }
        />
        <StatCard
          icon={ClipboardList}
          label="Последний заказ"
          value={lastOrder ? lastOrder.number : "—"}
          hint={lastOrder ? <Money value={lastOrder.total} /> : "заказов пока нет"}
        />
      </section>

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0" aria-labelledby="recent-orders">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="recent-orders" className="text-lg font-semibold">
              Последние заказы
            </h2>
            <Link
              href="/portal/orders"
              className="inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
            >
              Все заказы
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <OrdersList
            orders={recent}
            empty={
              <EmptyState
                icon={ClipboardList}
                title="Заказов пока нет"
                description="Соберите корзину в каталоге — первый заказ появится здесь."
                action={
                  <Button asChild variant="brand">
                    <Link href="/portal/catalog">Перейти в каталог</Link>
                  </Button>
                }
              />
            }
          />
        </section>

        <section className="rounded-xl border bg-card" aria-labelledby="active-orders">
          <h2 id="active-orders" className="border-b px-5 py-4 text-base font-semibold">
            В работе · {active.length}
          </h2>
          {active.length === 0 ? (
            <EmptyState
              size="compact"
              icon={Truck}
              title="Активных заказов нет"
              description="Новые заказы появятся здесь сразу после отправки."
            />
          ) : (
            <ul className="divide-y">
              {active.slice(0, 6).map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/portal/orders/${order.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{order.number}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(order.created_at)} · <Money value={order.total} />
                      </p>
                    </div>
                    <StatusBadge kind="order" status={order.status} size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {active.length > 6 ? (
            <Link href="/portal/orders" className="block border-t px-5 py-3 text-sm font-medium text-link hover:underline">
              Ещё {active.length - 6}
            </Link>
          ) : null}
        </section>
      </div>
    </div>
  );
}
