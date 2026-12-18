import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, SearchX } from "lucide-react";

import { AdminTable, type AdminColumn } from "@/components/admin/AdminTable";
import { Mono } from "@/components/admin/Blocks";
import { SearchBox, SelectFilter } from "@/components/admin/Filters";
import { Pager } from "@/components/admin/Pager";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { readEnumParam, readPage, readParam, sanitizeSearch } from "@/lib/admin/params";
import { listOrders, PAGE_SIZE, type OrderListRow } from "@/lib/admin/queries";
import { EXCHANGE_STATE_META, ORDER_STATUSES, ORDER_STATUS_META } from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { ExchangeState } from "@/lib/types";

export const metadata: Metadata = { title: "Заказы" };

const PATH = "/admin/orders";
const EXCHANGE_STATES: ExchangeState[] = ["pending", "synced", "error"];

const columns: AdminColumn<OrderListRow>[] = [
  {
    key: "number",
    header: "Номер",
    cell: (row) => <span className="font-medium text-link">{row.number}</span>,
  },
  {
    key: "date",
    header: "Дата",
    cell: (row) => <span className="tabular text-muted-foreground">{formatDateTime(row.created_at)}</span>,
  },
  {
    key: "company",
    header: "Партнёр",
    cell: (row) => <span className="block max-w-64 truncate">{row.company?.name ?? "—"}</span>,
  },
  {
    key: "items",
    header: "Позиций",
    align: "right",
    cell: (row) => <span className="tabular">{formatNumber(row.items_count)}</span>,
  },
  { key: "total", header: "Сумма", align: "right", cell: (row) => <Money value={row.total} className="font-medium" /> },
  { key: "status", header: "Статус", cell: (row) => <StatusBadge kind="order" status={row.status} size="sm" /> },
  {
    key: "exchange",
    header: "Обмен с 1С",
    cell: (row) => (
      <span title={row.exchange_error ?? undefined}>
        <StatusBadge kind="exchange" status={row.exchange_status} size="sm" />
      </span>
    ),
  },
  {
    key: "onec",
    header: "Номер 1С",
    cell: (row) => (row.onec_number ? <Mono>{row.onec_number}</Mono> : <span className="text-muted-foreground">—</span>),
  },
];

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireRole("admin");
  const params = await searchParams;
  const status = readEnumParam(params, "status", ORDER_STATUSES);
  const exchange = readEnumParam(params, "exchange", EXCHANGE_STATES);
  const q = sanitizeSearch(readParam(params, "q"));
  const page = readPage(params);

  const { rows, total } = await listOrders({ status, exchange, q, page });
  const filtered = Boolean(status || exchange || q);

  return (
    <>
      <PageHeader
        title="Заказы"
        description="Все заказы партнёров: статус выполнения, передача в 1С и номер документа учётной системы."
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Номер заказа или номер 1С" label="Поиск по номеру заказа" />
        <SelectFilter
          param="status"
          label="Статус заказа"
          allLabel="Все статусы"
          options={ORDER_STATUSES.map((value) => ({ value, label: ORDER_STATUS_META[value].label }))}
        />
        <SelectFilter
          param="exchange"
          label="Статус обмена"
          allLabel="Обмен: любой статус"
          className="sm:w-56"
          options={EXCHANGE_STATES.map((value) => ({ value, label: EXCHANGE_STATE_META[value].label }))}
        />
        {filtered ? (
          <Link href={PATH} className="text-sm font-medium text-link hover:underline sm:ml-1">
            Сбросить
          </Link>
        ) : null}
      </div>

      <AdminTable
        caption="Заказы партнёров"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => `${PATH}/${row.id}`}
        rowLabel={(row) => `Открыть заказ ${row.number}`}
        rowClassName={(row) => (row.exchange_status === "error" ? "bg-danger-soft/40" : undefined)}
        empty={
          filtered ? (
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Заказы не найдены"
              description="Измените номер или условия фильтра."
              action={
                <Link href={PATH} className="text-sm font-medium text-link hover:underline">
                  Сбросить фильтры
                </Link>
              }
            />
          ) : (
            <EmptyState
              size="compact"
              icon={ClipboardList}
              title="Заказов пока нет"
              description="Заказы появятся, когда партнёры оформят их в кабинете."
            />
          )
        }
      />
      <Pager pathname={PATH} searchParams={params} page={page} pageSize={PAGE_SIZE.orders} total={total} />
    </>
  );
}
