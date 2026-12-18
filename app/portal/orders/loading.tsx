import { HeaderSkeleton, LoadingLabel, RowsSkeleton } from "@/components/portal/Skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function PortalOrdersLoading() {
  return (
    <div role="status">
      <LoadingLabel />
      <HeaderSkeleton withActions />
      <div className="mb-4 flex flex-wrap gap-2">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <RowsSkeleton rows={7} />
    </div>
  );
}
