"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ONEC_NAV } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Панель разделов эмулятора. Раздел «Заказы клиентов» остаётся активным и на форме документа. */
export function OnecNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Разделы 1С" className="flex h-9 shrink-0 items-end gap-0.5 border-b border-onec-panel-border bg-onec-panel px-2">
      {ONEC_NAV.map((item) => {
        const active = item.exact
          ? pathname === item.href || pathname.startsWith(`${item.href}/orders/`)
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-t-sm border border-b-0 border-transparent px-3 py-1.5 text-onec-text hover:bg-white/70",
              active && "border-onec-panel-border bg-white font-bold",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
