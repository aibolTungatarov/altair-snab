import { HeaderSkeleton, LoadingLabel, RowsSkeleton } from "@/components/portal/Skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function PortalCatalogLoading() {
  return (
    <div role="status">
      <LoadingLabel />
      <HeaderSkeleton />
      <Skeleton className="mb-4 h-[74px] w-full rounded-xl" />
      <Skeleton className="mb-4 h-4 w-40" />
      <RowsSkeleton rows={8} />
    </div>
  );
}
