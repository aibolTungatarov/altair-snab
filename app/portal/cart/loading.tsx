import { CardSkeleton, HeaderSkeleton, LoadingLabel, RowsSkeleton } from "@/components/portal/Skeletons";

export default function PortalCartLoading() {
  return (
    <div role="status">
      <LoadingLabel />
      <HeaderSkeleton />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <RowsSkeleton rows={4} />
        <div className="flex flex-col gap-4">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={6} />
        </div>
      </div>
    </div>
  );
}
