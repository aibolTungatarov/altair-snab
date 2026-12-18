import Link from "next/link";

import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type DataTableColumn<T> = {
  /** Уникальный ключ колонки. */
  key: string;
  header: React.ReactNode;
  /** Содержимое ячейки. */
  cell: (row: T, index: number) => React.ReactNode;
  align?: "left" | "right" | "center";
  /** Классы для th и td (ширина, скрытие на мобильном: «hidden md:table-cell»). */
  className?: string;
  headerClassName?: string;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Ссылка строки: первая ячейка становится ссылкой, вся строка подсвечивается при наведении. */
  rowHref?: (row: T) => string | undefined;
  /** Классы строки (например, выделить новые жирным). */
  rowClassName?: (row: T) => string | undefined;
  /** Что показать, если строк нет (обычно <EmptyState size="compact" />). */
  empty?: React.ReactNode;
  /** dense — плотные строки для админки. */
  density?: "default" | "dense";
  /** Подпись таблицы для скринридеров. */
  caption?: string;
  className?: string;
};

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

/**
 * Простая серверная таблица. На узких экранах прокручивается по горизонтали.
 * Сортировка, фильтры и пагинация — через параметры URL на стороне страницы.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  rowClassName,
  empty,
  density = "default",
  caption,
  className,
}: DataTableProps<T>) {
  const cellPadding = density === "dense" ? "px-3 py-2" : "px-4 py-3";

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card", className)}>
      <Table>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            {columns.map((column) => (
              <TableHead
                key={column.key}
                className={cn(
                  "h-10 text-xs font-semibold tracking-wide text-muted-foreground uppercase",
                  density === "dense" ? "px-3" : "px-4",
                  ALIGN[column.align ?? "left"],
                  column.className,
                  column.headerClassName,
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
              <TableCell colSpan={columns.length} className="p-0">
                {empty ?? <p className="px-4 py-10 text-center text-sm text-muted-foreground">Нет данных</p>}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, rowIndex) => {
              const href = rowHref?.(row);
              return (
                <TableRow key={rowKey(row)} className={cn(href && "relative", rowClassName?.(row))}>
                  {columns.map((column, columnIndex) => (
                    <TableCell
                      key={column.key}
                      className={cn(cellPadding, "align-middle", ALIGN[column.align ?? "left"], column.className)}
                    >
                      {href && columnIndex === 0 ? (
                        <Link
                          href={href}
                          className="font-medium text-link outline-none after:absolute after:inset-0 hover:underline focus-visible:underline"
                        >
                          {column.cell(row, rowIndex)}
                        </Link>
                      ) : (
                        column.cell(row, rowIndex)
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
