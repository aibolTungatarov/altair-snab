import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, SearchX } from "lucide-react";

import { OrdersList } from "@/components/portal/OrdersList";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { requireApprovedPartner } from "@/lib/auth";
import { ORDER_STATUS_META, ORDER_STATUSES } from "@/lib/constants";
import { countOrdersByStatus, listOrders, parseOrderStatus } from "@/lib/orders/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Заказы" };

export default async function PortalOrdersPage({ searchParams }: PageProps<"/portal/orders">) {
  const user = await requireApprovedPartner();
  const { status: rawStatus } = await searchParams;
  const status = parseOrderStatus(rawStatus);

  const [orders, counts] = await Promise.all([
    listOrders(user.company.id, { status }),
    countOrdersByStatus(user.company.id),
  ]);

  const filters = [
    { value: null, label: "Все", count: counts.all },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_META[s].label, count: counts[s] })),
  ];

  return (
    <>
      <PageHeader
        title="Заказы"
        description="Все заказы вашей компании: статусы обновляются автоматически по данным 1С."
        actions={
          <Button asChild variant="brand">
            <Link href="/portal/catalog">Новый заказ</Link>
          </Button>
        }
      />

      <nav aria-label="Фильтр по статусу" className="mb-4 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = filter.value === status;
          return (
            <Link
              key={filter.label}
              href={filter.value ? `/portal/orders?status=${filter.value}` : "/portal/orders"}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs tabular",
                  active ? "bg-white/20" : "bg-muted text-muted-foreground",
                )}
              >
                {filter.count}
              </span>
            </Link>
          );
        })}
      </nav>

      <OrdersList
        orders={orders}
        empty={
          status ? (
            <EmptyState
              icon={SearchX}
              title={`Нет заказов в статусе «${ORDER_STATUS_META[status].label}»`}
              description="Выберите другой статус или посмотрите все заказы."
              action={
                <Button asChild variant="outline">
                  <Link href="/portal/orders">Все заказы</Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Заказов пока нет"
              description="Соберите корзину в каталоге — заказ уйдёт в 1С сразу после отправки."
              action={
                <Button asChild variant="brand">
                  <Link href="/portal/catalog">Перейти в каталог</Link>
                </Button>
              }
            />
          )
        }
      />
    </>
  );
}
