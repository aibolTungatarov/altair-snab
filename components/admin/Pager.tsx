import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { buildHref, type SearchParamsRecord } from "@/lib/admin/params";
import { formatNumber } from "@/lib/format";

type PagerProps = {
  pathname: string;
  searchParams: SearchParamsRecord;
  page: number;
  pageSize: number;
  total: number;
};

/** Пагинация по параметру `page` в адресе. */
export function Pager({ pathname, searchParams, page, pageSize, total }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const href = (target: number) =>
    buildHref(pathname, searchParams, { page: target > 1 ? target : undefined, log: undefined, company: undefined });

  const linkClass =
    "inline-flex h-8 items-center gap-1 rounded-md border bg-card px-2.5 text-sm font-medium transition-colors hover:bg-accent";
  const disabledClass = "pointer-events-none opacity-40";

  return (
    <nav
      aria-label="Страницы"
      className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="tabular">
        {total === 0
          ? "Нет записей"
          : `Показаны ${formatNumber(from)}–${formatNumber(to)} из ${formatNumber(total)}`}
      </p>
      {pages > 1 ? (
        <div className="flex items-center gap-2">
          <Link
            href={href(page - 1)}
            aria-disabled={page <= 1}
            tabIndex={page <= 1 ? -1 : undefined}
            className={cn(linkClass, page <= 1 && disabledClass)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Назад
          </Link>
          <span className="tabular px-1 text-foreground">
            {page} из {pages}
          </span>
          <Link
            href={href(page + 1)}
            aria-disabled={page >= pages}
            tabIndex={page >= pages ? -1 : undefined}
            className={cn(linkClass, page >= pages && disabledClass)}
          >
            Вперёд
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </nav>
  );
}
