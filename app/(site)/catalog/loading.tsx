import { Skeleton } from "@/components/ui/skeleton";

export default function CatalogLoading() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Загрузка каталога">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-10 w-56" />
      <Skeleton className="mt-3 h-5 w-full max-w-xl" />
      <div className="mt-6 flex gap-2 overflow-hidden lg:hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-32 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 *:min-w-0 gap-8 lg:mt-10 lg:grid-cols-[248px_1fr]">
        <div className="hidden flex-col gap-2 lg:flex">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
          <Skeleton className="mt-4 h-44 w-full rounded-xl" />
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-[70px] w-full rounded-xl" />
          <Skeleton className="h-5 w-48" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex flex-col gap-3 rounded-xl border bg-card p-2">
                <Skeleton className="aspect-[4/3] w-full rounded-lg" />
                <div className="flex flex-col gap-3 p-2">
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="mt-2 h-6 w-24" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
