import { cn } from "@/lib/utils";
import { NavIcon } from "@/components/shared/NavIcon";
import { NavLink } from "@/components/shared/NavLink";
import type { NavItem } from "@/lib/constants";

type SidebarNavProps = {
  items: NavItem[];
  /** Счётчики у пунктов меню: { "/admin/partners": 3 }. */
  counters?: Record<string, number | undefined>;
  className?: string;
};

/** Вертикальное меню раздела с подсветкой активного пункта. */
export function SidebarNav({ items, counters, className }: SidebarNavProps) {
  return (
    <nav aria-label="Разделы" className={cn("flex flex-col gap-1", className)}>
      {items.map((item) => {
        const counter = counters?.[item.href];
        return (
          <NavLink
            key={item.href}
            href={item.href}
            exact={item.exact}
            className="group flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            activeClassName="bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
          >
            <NavIcon name={item.icon} className="size-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
            {counter ? (
              <span className="ml-auto rounded-full bg-brand px-1.5 py-0.5 text-[11px] leading-none font-semibold text-brand-foreground tabular">
                {counter}
              </span>
            ) : null}
          </NavLink>
        );
      })}
    </nav>
  );
}
