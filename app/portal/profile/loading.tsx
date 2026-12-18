import { CardSkeleton, HeaderSkeleton, LoadingLabel } from "@/components/portal/Skeletons";

export default function PortalProfileLoading() {
  return (
    <div role="status">
      <LoadingLabel />
      <HeaderSkeleton />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <CardSkeleton lines={8} />
        <CardSkeleton lines={4} />
      </div>
    </div>
  );
}
