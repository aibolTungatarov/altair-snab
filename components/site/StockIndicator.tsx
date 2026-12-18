import { cn } from "@/lib/utils";
import { formatQty } from "@/lib/format";
import { STOCK_LEVEL_LABELS, stockLevel } from "@/lib/pricing";

const DOT = { none: "bg-neutral/50", low: "bg-warning", ok: "bg-success" } as const;
const TEXT = { none: "text-muted-foreground", low: "text-warning", ok: "text-success" } as const;

/** Наличие товара: цветная точка и подпись; при showQty — остаток в единицах. */
export function StockIndicator({
  stock,
  packSize = 1,
  unit = "шт",
  showQty = false,
  className,
}: {
  stock: number;
  packSize?: number;
  unit?: string;
  showQty?: boolean;
  className?: string;
}) {
  const level = stockLevel(stock, packSize);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", TEXT[level], className)}>
      <span className={cn("size-1.5 rounded-full", DOT[level])} aria-hidden="true" />
      {STOCK_LEVEL_LABELS[level]}
      {showQty && level !== "none" ? <span className="font-normal text-muted-foreground">· {formatQty(stock, unit)}</span> : null}
    </span>
  );
}
