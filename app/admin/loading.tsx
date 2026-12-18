import { HeaderSkeleton, StatsSkeleton } from "@/components/admin/AdminSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
  return (
    <div role="status" aria-label="Загрузка">
      <HeaderSkeleton />
      <StatsSkeleton />
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-lg border bg-card">
          <div className="h-11 border-b" />
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
              <Skeleton className="size-8" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          ))}
        </div>
        <Skeleton className="h-48 rounded-lg" />
      </div>
      <span className="sr-only">Загружаем дашборд…</span>
    </div>
  );
}
