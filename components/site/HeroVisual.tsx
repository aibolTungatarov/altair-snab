import { Check, Drill, FileText, Nut, Disc3 } from "lucide-react";

import { Money } from "@/components/shared/Money";
import { cn } from "@/lib/utils";

/*
 * Иллюстрация первого экрана: карточка заказа с позициями и путь документа в 1С.
 * Чистая вёрстка, без картинок; для скринридеров — одно описание.
 */

const LINES = [
  { icon: Drill, name: "Дрель ударная Альтаир ДУ-850", qty: "10 шт", sum: 48_312 },
  { icon: Nut, name: "Анкер клиновой 10×100 мм", qty: "20 уп", sum: 31_328 },
  { icon: Disc3, name: "Диск алмазный сегментный 125 мм", qty: "40 шт", sum: 40_480 },
];

const TRACK = [
  { label: "Заказ оформлен", time: "09:15", done: true },
  { label: "Принят в 1С", time: "09:15", done: true },
  { label: "В работе", time: "10:02", done: true },
  { label: "Отгружен", time: "сегодня", done: false },
];

export function HeroVisual({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative mx-auto w-full max-w-[460px]", className)}
      role="img"
      aria-label="Пример заказа партнёра: три позиции по цене со скидкой и статусы документа в 1С"
    >
      <div className="absolute -inset-6 rounded-[28px] bg-[radial-gradient(closest-side,rgba(249,115,22,0.22),transparent)] blur-2xl" aria-hidden="true" />

      <div className="relative rounded-2xl border border-white/12 bg-white/[0.06] p-2 backdrop-blur-sm" aria-hidden="true">
        <div className="rounded-xl bg-card p-5 text-foreground">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Заказ партнёра</p>
              <p className="font-heading text-lg font-extrabold text-navy-900">ЗП-001012</p>
            </div>
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-hover">−12 % от РРЦ</span>
          </div>

          <ul className="mt-4 flex flex-col divide-y border-y">
            {LINES.map(({ icon: Icon, name, qty, sum }) => (
              <li key={name} className="flex items-center gap-3 py-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                  <Icon className="size-4.5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{name}</span>
                  <span className="text-xs text-muted-foreground">{qty}</span>
                </span>
                <Money value={sum} className="text-[13px] font-semibold" />
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">К оплате</span>
            <Money value={120_120} className="font-heading text-xl font-extrabold text-navy-900" />
          </div>
        </div>

        <div className="mt-2 rounded-xl bg-navy-950/70 p-4 text-white">
          <div className="mb-3 flex items-center gap-2 text-xs text-white/60">
            <FileText className="size-3.5" />
            Документ 1С <span className="font-mono text-white/90">АС00-004226</span>
          </div>
          <ol className="grid grid-cols-4 gap-2">
            {TRACK.map((step, index) => (
              <li key={step.label} className="flex flex-col gap-2">
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full",
                      step.done ? "bg-brand text-white" : "border border-white/30 text-white/40",
                    )}
                  >
                    {step.done ? <Check className="size-3" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  {index < TRACK.length - 1 ? (
                    <span className={cn("h-px flex-1", step.done && TRACK[index + 1].done ? "bg-brand" : "bg-white/20")} />
                  ) : null}
                </span>
                <span className="text-[11px] leading-tight text-white/85">{step.label}</span>
                <span className="text-[10px] text-white/45">{step.time}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
