import { Check, X } from "lucide-react";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { EXCHANGE_SOURCE_LABELS, ORDER_STATUS_META } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { OrderStatus, OrderStatusHistory } from "@/lib/types";
import { cn } from "@/lib/utils";

const FLOW: OrderStatus[] = ["new", "accepted", "in_progress", "shipped", "completed"];

/** Этапы заказа: пройденные, текущий и будущие. Для отменённого — путь до отмены. */
export function OrderProgress({ status, history }: { status: OrderStatus; history: OrderStatusHistory[] }) {
  const reached = new Set(history.map((h) => h.status));
  reached.add(status);
  const steps: OrderStatus[] =
    status === "cancelled" ? [...FLOW.filter((s) => reached.has(s)), "cancelled"] : FLOW;
  const currentIndex = steps.indexOf(status);

  return (
    <ol className="grid gap-3 sm:flex sm:items-start sm:gap-0" aria-label="Этапы заказа">
      {steps.map((step, index) => {
        const done = index < currentIndex || (index === currentIndex && step === "completed");
        const current = index === currentIndex;
        const cancelled = step === "cancelled";
        return (
          <li key={step} className="flex items-center gap-3 sm:flex-1 sm:flex-col sm:items-center sm:text-center">
            <div className="flex w-full items-center sm:justify-center">
              <span
                className={cn(
                  "hidden h-0.5 flex-1 sm:block",
                  index === 0 ? "invisible" : index <= currentIndex ? "bg-primary" : "bg-border",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold",
                  cancelled
                    ? "border-neutral bg-neutral text-white"
                    : done
                      ? "border-primary bg-primary text-primary-foreground"
                      : current
                        ? "border-brand bg-brand-soft text-brand-hover"
                        : "border-border bg-card text-muted-foreground",
                )}
                aria-hidden="true"
              >
                {cancelled ? <X className="size-4" /> : done ? <Check className="size-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  "hidden h-0.5 flex-1 sm:block",
                  index === steps.length - 1 ? "invisible" : index < currentIndex ? "bg-primary" : "bg-border",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "ml-3 text-sm sm:hidden",
                  current ? "font-semibold text-foreground" : index < currentIndex ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {ORDER_STATUS_META[step].label}
              </span>
            </div>
            <span
              className={cn(
                "mt-2 hidden px-1 text-xs sm:block",
                current ? "font-semibold text-foreground" : index < currentIndex ? "text-foreground" : "text-muted-foreground",
              )}
              aria-current={current ? "step" : undefined}
            >
              {ORDER_STATUS_META[step].label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** История статусов из order_status_history: новые сверху. */
export function OrderHistory({ history }: { history: OrderStatusHistory[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">История статусов пока пуста.</p>;
  }
  const items = [...history].reverse();
  return (
    <ol className="relative flex flex-col gap-5">
      {items.map((entry, index) => (
        <li key={entry.id} className="relative flex gap-3 pl-1">
          {index < items.length - 1 ? (
            <span className="absolute top-5 bottom-[-20px] left-[9px] w-px bg-border" aria-hidden="true" />
          ) : null}
          <span
            className={cn(
              "relative mt-1 size-[11px] shrink-0 rounded-full border-2",
              index === 0 ? "border-brand bg-brand" : "border-border bg-card",
            )}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <StatusBadge kind="order" status={entry.status} size="sm" />
              <time className="text-xs text-muted-foreground" dateTime={entry.created_at}>
                {formatDateTime(entry.created_at)}
              </time>
            </div>
            <p className="mt-1 text-sm text-foreground">
              {entry.actor ?? EXCHANGE_SOURCE_LABELS[entry.source]}
              <span className="text-muted-foreground"> · {EXCHANGE_SOURCE_LABELS[entry.source]}</span>
            </p>
            {entry.comment ? <p className="mt-0.5 text-sm text-muted-foreground">{entry.comment}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
