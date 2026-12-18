import { formatQty } from "@/lib/format";
import { STOCK_LEVEL_LABELS, stockLevel } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const DOT = { none: "bg-neutral/50", low: "bg-warning", ok: "bg-success" } as const;
const TEXT = { none: "text-muted-foreground", low: "text-warning", ok: "text-success" } as const;

/** Наличие товара: «В наличии · 64 шт», «Мало · 6 шт», «Нет в наличии». */
export function StockLabel({
  stock,
  packSize,
  unit,
  className,
}: {
  stock: number;
  packSize: number;
  unit: string;
  className?: string;
}) {
  const level = stockLevel(stock, packSize);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm whitespace-nowrap", className)}>
      <span className={cn("size-2 shrink-0 rounded-full", DOT[level])} aria-hidden="true" />
      <span className={cn("font-medium", TEXT[level])}>{STOCK_LEVEL_LABELS[level]}</span>
      {level !== "none" ? <span className="text-muted-foreground tabular">· {formatQty(stock, unit)}</span> : null}
    </span>
  );
}
