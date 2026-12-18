import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { InfoList, Mono } from "@/components/admin/Blocks";
import { JsonViewer } from "@/components/shared/JsonViewer";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  EXCHANGE_DIRECTION_LABELS,
  EXCHANGE_OPERATION_LABELS,
  type ExchangeOperation,
} from "@/lib/constants";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { ExchangeLog } from "@/lib/types";

export function operationLabel(operation: string): string {
  return EXCHANGE_OPERATION_LABELS[operation as ExchangeOperation] ?? operation;
}

/** Ссылка на объект записи журнала: заказ или карточка партнёра. */
export function entityHref(log: Pick<ExchangeLog, "entity_type" | "entity_id">): string | null {
  if (!log.entity_id) return null;
  if (log.entity_type === "order") return `/admin/orders/${log.entity_id}`;
  if (log.entity_type === "company") return `/admin/partners?company=${log.entity_id}`;
  return null;
}

/** HTTP-код ответа с цветом по классу ответа. */
export function HttpStatus({ status }: { status: number | null }) {
  if (status === null) return <span className="text-muted-foreground">—</span>;
  const tone = status >= 500 ? "text-danger" : status >= 400 ? "text-warning" : "text-success";
  return <span className={`tabular font-mono text-[12px] font-semibold ${tone}`}>{status}</span>;
}

/** Подробности записи журнала: параметры, ошибка, заголовки, запрос и ответ. */
export function ExchangeLogView({ log, compact = false }: { log: ExchangeLog; compact?: boolean }) {
  const href = entityHref(log);

  return (
    <div className="flex flex-col gap-4">
      <InfoList
        items={[
          { label: "Время", value: <span className="tabular">{formatDateTime(log.created_at, { withSeconds: true })}</span> },
          { label: "Направление", value: EXCHANGE_DIRECTION_LABELS[log.direction] },
          !compact && { label: "Операция", value: operationLabel(log.operation) },
          !compact && {
            label: "Объект",
            value: href ? (
              <Link href={href} className="inline-flex items-center gap-1 text-link hover:underline">
                {log.entity_label ?? "Открыть"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : (
              (log.entity_label ?? "—")
            ),
          },
          {
            label: "Запрос",
            value: log.method || log.url ? <Mono>{[log.method, log.url].filter(Boolean).join(" ")}</Mono> : "—",
            wide: true,
          },
          { label: "Ответ HTTP", value: <HttpStatus status={log.response_status} /> },
          { label: "Длительность", value: <span className="tabular">{formatDuration(log.duration_ms)}</span> },
          { label: "Попытка", value: <span className="tabular">{log.attempt}</span> },
          !compact && { label: "Статус", value: <StatusBadge kind="log" status={log.status} size="sm" /> },
          !compact && { label: "Correlation ID", value: <Mono>{log.correlation_id}</Mono>, wide: true },
        ]}
      />

      {log.error_message ? (
        <Alert variant={log.status === "error" ? "destructive" : "default"}>
          <AlertTitle>{log.status === "error" ? "Ошибка" : "Комментарий"}</AlertTitle>
          <AlertDescription>{log.error_message}</AlertDescription>
        </Alert>
      ) : null}

      <JsonViewer title="Заголовки запроса" value={log.request_headers} emptyText="Заголовки не сохранены" maxHeight={180} />
      <JsonViewer title="Тело запроса" value={log.request_body} emptyText="Тело запроса пустое" />
      <JsonViewer title="Ответ" value={log.response_body} emptyText="Ответа нет" />
    </div>
  );
}
