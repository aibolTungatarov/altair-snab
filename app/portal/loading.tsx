import { CardSkeleton, LoadingLabel, RowsSkeleton } from "@/components/portal/Skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function PortalDashboardLoading() {
  return (
    <div className="flex flex-col gap-8" role="status">
      <LoadingLabel />
      <Skeleton className="h-52 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <CardSkeleton key={index} lines={2} />
        ))}
      </div>
      <RowsSkeleton rows={5} />
    </div>
  );
}
