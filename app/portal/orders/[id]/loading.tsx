import { CardSkeleton, HeaderSkeleton, LoadingLabel, RowsSkeleton } from "@/components/portal/Skeletons";

export default function PortalOrderLoading() {
  return (
    <div role="status">
      <LoadingLabel />
      <HeaderSkeleton withActions />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <CardSkeleton lines={2} />
          <RowsSkeleton rows={4} />
        </div>
        <div className="flex flex-col gap-6">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={5} />
        </div>
      </div>
    </div>
  );
}
