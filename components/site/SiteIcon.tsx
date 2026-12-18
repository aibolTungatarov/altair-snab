import {
  BadgePercent,
  Boxes,
  Clock,
  FileCheck2,
  MapPinned,
  RefreshCw,
  Truck,
  UserRound,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  BadgePercent,
  Boxes,
  Clock,
  FileCheck2,
  MapPinned,
  RefreshCw,
  Truck,
  UserRound,
  Warehouse,
};

/** Иконка из набора публичного сайта по имени (имена хранятся в content.ts). */
export function SiteIcon({ name, className, strokeWidth = 1.75 }: { name: string; className?: string; strokeWidth?: number }) {
  const Icon = ICONS[name] ?? Boxes;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
