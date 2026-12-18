import { Skeleton } from "@/components/ui/skeleton";

/** Заголовок страницы-заглушки на время загрузки. */
export function HeaderSkeleton({ withActions = false }: { withActions?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {withActions ? <Skeleton className="h-9 w-40" /> : null}
    </div>
  );
}

export function RowsSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={className ?? "overflow-hidden rounded-xl border bg-card"} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 border-b px-4 py-4 last:border-b-0">
          <Skeleton className="size-10 shrink-0 rounded-md" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="hidden h-8 w-24 sm:block" />
          <Skeleton className="hidden h-8 w-32 md:block" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ lines = 4, className }: { lines?: number; className?: string }) {
  return (
    <div className={className ?? "rounded-xl border bg-card p-5"} aria-hidden="true">
      <Skeleton className="h-5 w-32" />
      <div className="mt-5 flex flex-col gap-3">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} className="h-4" style={{ width: `${90 - index * 12}%` }} />
        ))}
      </div>
    </div>
  );
}

export function LoadingLabel() {
  return <span className="sr-only">Загрузка…</span>;
}
