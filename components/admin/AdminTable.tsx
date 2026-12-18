import Link from "next/link";

import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type AdminColumn<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
};

type AdminTableProps<T> = {
  columns: AdminColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Ссылка строки: вся строка кликабельна. */
  rowHref?: (row: T) => string;
  /** Не прокручивать страницу при переходе (строка открывает боковую панель на той же странице). */
  preserveScroll?: boolean;
  /** Подпись ссылки строки для скринридеров. */
  rowLabel?: (row: T) => string;
  rowClassName?: (row: T) => string | undefined;
  /** Выделенная строка (открыта в боковой панели). */
  selectedKey?: string;
  empty: React.ReactNode;
  caption: string;
  /** Минимальная ширина таблицы: на узких экранах появляется горизонтальная прокрутка. */
  minWidth?: number;
  className?: string;
};

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

/** Плотная таблица админ-панели. */
export function AdminTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  preserveScroll = false,
  rowLabel,
  rowClassName,
  selectedKey,
  empty,
  caption,
  minWidth = 960,
  className,
}: AdminTableProps<T>) {
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <Table style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            {columns.map((column) => (
              <TableHead
                key={column.key}
                className={cn(
                  "h-9 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
                  ALIGN[column.align ?? "left"],
                  column.className,
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="p-0 whitespace-normal">
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => {
              const key = rowKey(row);
              const href = rowHref?.(row);
              return (
                <TableRow
                  key={key}
                  data-state={selectedKey === key ? "selected" : undefined}
                  className={cn(href && "relative cursor-pointer", rowClassName?.(row))}
                >
                  {columns.map((column, index) => (
                    <TableCell
                      key={column.key}
                      className={cn("px-3 py-2 text-[13px]", ALIGN[column.align ?? "left"], column.className)}
                    >
                      {href && index === 0 ? (
                        <Link
                          href={href}
                          scroll={!preserveScroll}
                          aria-label={rowLabel?.(row)}
                          className="outline-none after:absolute after:inset-0 focus-visible:underline"
                        >
                          {column.cell(row)}
                        </Link>
                      ) : (
                        column.cell(row)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
