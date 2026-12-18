import Link from "next/link";

import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export type StatusTab = { value: string | undefined; label: string; count: number; href: string };

/** Вкладки-фильтр по статусу со счётчиками; состояние хранится в адресе. */
export function StatusTabs({ tabs, active, label }: { tabs: StatusTab[]; active: string | undefined; label: string }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="inline-flex min-w-max items-center gap-1 rounded-lg border bg-card p-1">
        {tabs.map((tab) => {
          const isActive = tab.value === active;
          return (
            <li key={tab.value ?? "all"}>
              <Link
                href={tab.href}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "tabular rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold",
                    isActive ? "bg-white/15 text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {formatNumber(tab.count)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
