import { Skeleton } from "@/components/ui/skeleton";

/** Заголовок страницы при загрузке. */
export function HeaderSkeleton({ withActions = false }: { withActions?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {withActions ? <Skeleton className="h-9 w-44" /> : null}
    </div>
  );
}

/** Таблица при загрузке: панель фильтров и строки. */
export function TableSkeleton({ rows = 10, filters = true }: { rows?: number; filters?: boolean }) {
  return (
    <div role="status" aria-label="Загрузка">
      {filters ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-9 w-48" />
        </div>
      ) : null}
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="h-9 border-b bg-muted/60" />
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 border-b px-3 py-3 last:border-b-0">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Загружаем данные…</span>
    </div>
  );
}

/** Сетка карточек-показателей при загрузке. */
export function StatsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-lg border bg-card p-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-7 w-20" />
          <Skeleton className="mt-2 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}
