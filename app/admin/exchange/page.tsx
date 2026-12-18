import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, SearchX } from "lucide-react";

import { AdminTable, type AdminColumn } from "@/components/admin/AdminTable";
import { SheetSection } from "@/components/admin/Blocks";
import { RetryExchangeButton } from "@/components/admin/ExchangeButtons";
import { ExchangeLogView, HttpStatus, operationLabel } from "@/components/admin/ExchangeLogView";
import { SelectFilter } from "@/components/admin/Filters";
import { Pager } from "@/components/admin/Pager";
import { UrlSheet } from "@/components/admin/UrlSheet";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { buildHref, isUuid, readEnumParam, readPage, readParam } from "@/lib/admin/params";
import {
  getExchangeLogDetails,
  listExchangeLog,
  PAGE_SIZE,
  RETRYABLE_OPERATIONS,
  type ExchangeChainRow,
  type ExchangeListRow,
} from "@/lib/admin/queries";
import {
  EXCHANGE_DIRECTION_LABELS,
  EXCHANGE_LOG_STATUS_META,
  EXCHANGE_OPERATIONS,
  EXCHANGE_OPERATION_LABELS,
} from "@/lib/constants";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { ExchangeDirection, ExchangeLogStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Журнал обмена" };

const PATH = "/admin/exchange";
const DIRECTIONS: ExchangeDirection[] = ["outbound", "inbound"];
const LOG_STATUSES: ExchangeLogStatus[] = ["success", "error", "pending"];

export default async function AdminExchangePage({ searchParams }: PageProps<"/admin/exchange">) {
  await requireRole("admin");
  const params = await searchParams;
  const direction = readEnumParam(params, "direction", DIRECTIONS);
  const operation = readEnumParam(params, "operation", EXCHANGE_OPERATIONS);
  const status = readEnumParam(params, "status", LOG_STATUSES);
  const page = readPage(params);
  const logParam = readParam(params, "log");
  const selectedId = isUuid(logParam) ? logParam : undefined;

  const [{ rows, total }, details] = await Promise.all([
    listExchangeLog({ direction, operation, status, page }),
    selectedId ? getExchangeLogDetails(selectedId) : Promise.resolve(null),
  ]);
  const filtered = Boolean(direction || operation || status);
  const closeHref = buildHref(PATH, params, { log: undefined });

  const columns: AdminColumn<ExchangeListRow>[] = [
    {
      key: "time",
      header: "Время",
      cell: (row) => (
        <span className="tabular text-foreground">{formatDateTime(row.created_at, { withSeconds: true })}</span>
      ),
    },
    {
      key: "direction",
      header: "Направление",
      cell: (row) => (
        <span className={row.direction === "outbound" ? "text-foreground" : "text-info"}>
          {EXCHANGE_DIRECTION_LABELS[row.direction]}
        </span>
      ),
    },
    { key: "operation", header: "Операция", cell: (row) => <span className="font-medium">{operationLabel(row.operation)}</span> },
    {
      key: "entity",
      header: "Объект",
      cell: (row) => (
        <span className="flex max-w-60 flex-col">
          <span className="truncate">{row.entity_label ?? "—"}</span>
          {row.status === "error" && row.error_message ? (
            <span className="truncate text-xs text-danger">{row.error_message}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: "http",
      header: "HTTP",
      cell: (row) => (
        <span className="inline-flex items-center gap-2">
          <span className="font-mono text-[11px] text-muted-foreground">{row.method ?? ""}</span>
          <HttpStatus status={row.response_status} />
        </span>
      ),
    },
    {
      key: "duration",
      header: "Время ответа",
      align: "right",
      cell: (row) => <span className="tabular text-muted-foreground">{formatDuration(row.duration_ms)}</span>,
    },
    { key: "attempt", header: "Попытка", align: "center", cell: (row) => <span className="tabular">{row.attempt}</span> },
    { key: "status", header: "Статус", cell: (row) => <StatusBadge kind="log" status={row.status} size="sm" /> },
  ];

  const log = details?.log;
  const canRetry = Boolean(
    log && log.status === "error" && log.direction === "outbound" && RETRYABLE_OPERATIONS.includes(log.operation),
  );

  return (
    <>
      <PageHeader
        title="Журнал обмена"
        description="Все запросы сайта к 1С и входящие уведомления из 1С: тело запроса, ответ, длительность и повторы."
        actions={<AutoRefresh enabled={!log} />}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SelectFilter
          param="direction"
          label="Направление"
          allLabel="Все направления"
          options={DIRECTIONS.map((value) => ({ value, label: EXCHANGE_DIRECTION_LABELS[value] }))}
        />
        <SelectFilter
          param="operation"
          label="Операция"
          allLabel="Все операции"
          options={EXCHANGE_OPERATIONS.map((value) => ({ value, label: EXCHANGE_OPERATION_LABELS[value] }))}
        />
        <SelectFilter
          param="status"
          label="Статус"
          allLabel="Все статусы"
          options={LOG_STATUSES.map((value) => ({ value, label: EXCHANGE_LOG_STATUS_META[value].label }))}
        />
        {filtered ? (
          <Link href={PATH} className="text-sm font-medium text-link hover:underline sm:ml-1">
            Сбросить
          </Link>
        ) : null}
      </div>

      <AdminTable
        caption="Журнал обмена с 1С"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => buildHref(PATH, params, { log: row.id })}
        preserveScroll
        rowLabel={(row) => `Открыть запись: ${operationLabel(row.operation)}, ${formatDateTime(row.created_at)}`}
        selectedKey={selectedId}
        rowClassName={(row) => (row.status === "error" ? "bg-danger-soft/40" : undefined)}
        minWidth={1000}
        empty={
          filtered ? (
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Записей с такими условиями нет"
              description="Измените фильтры, чтобы увидеть другие операции."
              action={
                <Link href={PATH} className="text-sm font-medium text-link hover:underline">
                  Сбросить фильтры
                </Link>
              }
            />
          ) : (
            <EmptyState
              size="compact"
              icon={ArrowLeftRight}
              title="Журнал пока пуст"
              description="Здесь появятся передача заказов и контрагентов в 1С, статусы и выгрузки цен."
            />
          )
        }
      />
      <Pager pathname={PATH} searchParams={params} page={page} pageSize={PAGE_SIZE.exchange} total={total} />

      <UrlSheet
        open={Boolean(log)}
        closeHref={closeHref}
        title={log ? operationLabel(log.operation) : "Запись журнала"}
        description={log ? [log.entity_label, EXCHANGE_DIRECTION_LABELS[log.direction]].filter(Boolean).join(" · ") : undefined}
        headerExtra={
          log ? (
            <>
              <StatusBadge kind="log" status={log.status} />
              {canRetry ? <RetryExchangeButton logId={log.id} openNewEntry /> : null}
            </>
          ) : null
        }
      >
        {details ? (
          <div className="flex flex-col">
            {details.chain.length > 0 ? (
              <SheetSection title="Цепочка повторов">
                <RetryChain chain={details.chain} currentId={details.log.id} params={params} />
              </SheetSection>
            ) : null}
            <SheetSection title="Подробности">
              <ExchangeLogView log={details.log} />
            </SheetSection>
          </div>
        ) : null}
      </UrlSheet>

      {logParam && !details ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Запись журнала не найдена.{" "}
          <Link href={closeHref} className="text-link hover:underline">
            Закрыть
          </Link>
        </p>
      ) : null}
    </>
  );
}

function RetryChain({
  chain,
  currentId,
  params,
}: {
  chain: ExchangeChainRow[];
  currentId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  return (
    <ol className="flex flex-col divide-y rounded-md border">
      {chain.map((item) => {
        const current = item.id === currentId;
        return (
          <li key={item.id} className={current ? "bg-accent/60" : undefined}>
            <Link
              href={buildHref(PATH, params, { log: item.id })}
              scroll={false}
              aria-current={current ? "true" : undefined}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[13px] hover:bg-muted/50"
            >
              <span className="w-20 shrink-0 font-medium">Попытка {item.attempt}</span>
              <span className="tabular w-36 shrink-0 text-muted-foreground">
                {formatDateTime(item.created_at, { withSeconds: true })}
              </span>
              <HttpStatus status={item.response_status} />
              <span className="hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block">
                {item.error_message ?? ""}
              </span>
              <span className="flex-1 sm:hidden" aria-hidden="true" />
              <StatusBadge kind="log" status={item.status} size="sm" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
