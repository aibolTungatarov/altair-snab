import { Plus } from "lucide-react";

import type { FaqItem } from "@/components/site/content";

/** FAQ-аккордеон на нативных details/summary: работает без JavaScript и доступен с клавиатуры. */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y overflow-hidden rounded-xl border bg-card">
      {items.map((item, index) => (
        <details key={item.q} className="group" open={index === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-heading text-base font-bold text-navy-900 transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/60 sm:px-6 sm:py-5 [&::-webkit-details-marker]:hidden">
            {item.q}
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-navy-700 transition-transform duration-200 group-open:rotate-45 group-open:border-brand group-open:text-brand">
              <Plus className="size-4" aria-hidden="true" />
            </span>
          </summary>
          <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6 sm:text-base">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
