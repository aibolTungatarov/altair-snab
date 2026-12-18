"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

type QtyStepperProps = {
  value: number;
  /** Шаг — размер упаковки. */
  step: number;
  min?: number;
  /** Максимум (остаток, округлённый до упаковок). */
  max: number;
  /** Вызывается с уже приведённым значением (кратно step, в пределах min..max). */
  onChange: (value: number) => void;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
  className?: string;
};

function clampToStep(raw: number, step: number, min: number, max: number): number {
  const safeStep = Math.max(1, step);
  if (!Number.isFinite(raw) || raw <= 0) return min;
  const snapped = Math.ceil(raw / safeStep) * safeStep;
  return Math.min(Math.max(snapped, min), Math.max(max, min));
}

/** Поле количества с кнопками −/+ и шагом упаковки. Ввод с клавиатуры применяется по Enter или при потере фокуса. */
export function QtyStepper({
  value,
  step,
  min = step,
  max,
  onChange,
  disabled = false,
  size = "md",
  label = "Количество",
  className,
}: QtyStepperProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit(raw: string) {
    setDraft(null);
    const next = clampToStep(Number(raw.replace(",", ".")), step, min, max);
    if (next !== value) onChange(next);
  }

  const button = cn(
    "flex shrink-0 items-center justify-center text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-40",
    size === "sm" ? "size-8" : "size-9",
  );

  return (
    <div
      className={cn(
        "inline-flex items-center overflow-hidden rounded-md border bg-background",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        className={button}
        aria-label="Уменьшить количество"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        disabled={disabled}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
        onBlur={(event) => draft !== null && commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(event.currentTarget.value);
          }
        }}
        className={cn(
          "w-full min-w-0 border-x bg-transparent text-center text-sm font-medium tabular outline-none focus:bg-navy-50",
          size === "sm" ? "h-8" : "h-9",
        )}
      />
      <button
        type="button"
        className={button}
        aria-label="Увеличить количество"
        disabled={disabled || value + step > max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        <Plus className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
