import {
  ArrowLeftRight,
  Building2,
  Circle,
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  ArrowLeftRight,
  Building2,
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShoppingCart,
  Users,
};

/** Иконка пункта навигации по имени из lib/constants (PORTAL_NAV, ADMIN_NAV). */
export function NavIcon({ name, className }: { name?: string; className?: string }) {
  const Icon = (name && ICONS[name]) || Circle;
  return <Icon className={className} aria-hidden="true" />;
}
