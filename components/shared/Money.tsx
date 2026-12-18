import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";

type MoneyProps = {
  value: number | string | null | undefined;
  /** Зачёркнутая цена (РРЦ рядом с ценой партнёра). */
  strike?: boolean;
  /** Приглушённый цвет. */
  muted?: boolean;
  /** Всегда показывать копейки. */
  decimals?: boolean;
  className?: string;
};

/** Сумма в валюте проекта. Деньги выводятся только через formatMoney (SPEC §2). */
export function Money({ value, strike = false, muted = false, decimals = false, className }: MoneyProps) {
  return (
    <span
      className={cn(
        "tabular whitespace-nowrap",
        strike && "line-through decoration-1",
        muted && "text-muted-foreground",
        className,
      )}
    >
      {formatMoney(value, { alwaysDecimals: decimals })}
    </span>
  );
}
