import { cn } from "@/lib/utils";
import {
  COMPANY_STATUS_META,
  EXCHANGE_LOG_STATUS_META,
  EXCHANGE_STATE_META,
  ONEC_ORDER_STATUS_META,
  ORDER_STATUS_META,
  type BadgeTone,
  type StatusMeta,
} from "@/lib/constants";
import type { CompanyStatus, ExchangeLogStatus, ExchangeState, OnecOrderStatus, OrderStatus } from "@/lib/types";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-neutral-soft text-neutral",
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  brand: "bg-brand-soft text-brand-hover",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-neutral",
  info: "bg-info",
  warning: "bg-warning",
  success: "bg-success",
  danger: "bg-danger",
  brand: "bg-brand",
};

const META = {
  order: ORDER_STATUS_META,
  exchange: EXCHANGE_STATE_META,
  company: COMPANY_STATUS_META,
  log: EXCHANGE_LOG_STATUS_META,
  onec: ONEC_ORDER_STATUS_META,
} as const;

export type StatusBadgeProps = (
  | { kind: "order"; status: OrderStatus }
  | { kind: "exchange"; status: ExchangeState }
  | { kind: "company"; status: CompanyStatus }
  | { kind: "log"; status: ExchangeLogStatus }
  | { kind: "onec"; status: OnecOrderStatus }
) & {
  size?: "sm" | "md";
  /** Показать цветную точку перед подписью. */
  dot?: boolean;
  className?: string;
};

/** Единственный способ показать статус заказа, обмена, заявки или записи журнала (SPEC §5). */
export function StatusBadge({ kind, status, size = "md", dot = true, className }: StatusBadgeProps) {
  const meta: StatusMeta =
    (META[kind] as Record<string, StatusMeta>)[status] ?? { label: String(status), tone: "neutral" };

  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        TONE_CLASSES[meta.tone],
        className,
      )}
    >
      {dot ? <span className={cn("size-1.5 rounded-full", DOT_CLASSES[meta.tone])} aria-hidden="true" /> : null}
      {meta.label}
    </span>
  );
}

/** Произвольная подпись в тех же тонах (например, «Скидка 12 %»). */
export function ToneBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
