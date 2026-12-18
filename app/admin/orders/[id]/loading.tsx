import { HeaderSkeleton } from "@/components/admin/AdminSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminOrderLoading() {
  return (
    <div role="status" aria-label="Загрузка">
      <Skeleton className="mb-3 h-4 w-40" />
      <HeaderSkeleton withActions />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-80 rounded-lg" />
          <Skeleton className="h-56 rounded-lg" />
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-52 rounded-lg" />
          <Skeleton className="h-60 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      </div>
      <span className="sr-only">Загружаем заказ…</span>
    </div>
  );
}
