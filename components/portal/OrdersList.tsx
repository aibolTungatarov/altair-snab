import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Money } from "@/components/shared/Money";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCount, formatDate, formatDateTime } from "@/lib/format";
import type { OrderListRow } from "@/lib/orders/queries";

const columns: DataTableColumn<OrderListRow>[] = [
  { key: "number", header: "Номер", cell: (row) => <span className="whitespace-nowrap">{row.number}</span> },
  {
    key: "date",
    header: "Дата",
    cell: (row) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.created_at)}</span>,
  },
  {
    key: "items",
    header: "Позиций",
    align: "right",
    className: "hidden xl:table-cell",
    cell: (row) => <span className="tabular">{row.items_count}</span>,
  },
  {
    key: "total",
    header: "Сумма",
    align: "right",
    cell: (row) => <Money value={row.total} className="font-medium" />,
  },
  { key: "status", header: "Статус", cell: (row) => <StatusBadge kind="order" status={row.status} /> },
  { key: "exchange", header: "Обмен с 1С", cell: (row) => <StatusBadge kind="exchange" status={row.exchange_status} /> },
  {
    key: "onec",
    header: "Номер 1С",
    cell: (row) =>
      row.onec_number ? (
        <span className="font-mono text-xs whitespace-nowrap">{row.onec_number}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
];

/** Список заказов: таблица от 1024 px, карточки на узких экранах. */
export function OrdersList({ orders, empty }: { orders: OrderListRow[]; empty: React.ReactNode }) {
  if (orders.length === 0) return <>{empty}</>;
  return (
    <>
      <DataTable
        className="hidden lg:block"
        caption="Заказы компании"
        columns={columns}
        rows={orders}
        rowKey={(row) => row.id}
        rowHref={(row) => `/portal/orders/${row.id}`}
      />
      <ul className="flex flex-col gap-3 lg:hidden" aria-label="Заказы компании">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={`/portal/orders/${order.id}`}
              className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-navy-100 hover:bg-navy-50/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-foreground">{order.number}</p>
                  <Money value={order.total} className="font-semibold" />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(order.created_at)} · {formatCount(order.items_count, ["позиция", "позиции", "позиций"])}
                  {order.onec_number ? ` · 1С: ${order.onec_number}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge kind="order" status={order.status} size="sm" />
                  <StatusBadge kind="exchange" status={order.exchange_status} size="sm" />
                </div>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
