"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { saveSettingsAction } from "@/app/1c/actions";
import { CommandBar, CommandButton } from "@/components/onec/ui";
import { cn } from "@/lib/utils";

type Props = { isAvailable: boolean; latencyMs: number; maxLatencyMs: number; timeoutMs: number };

const LATENCY_PRESETS = [0, 400, 1500, 4000, 9000];

/** Форма «Доступность базы»: переключатель и задержка ответа API эмулятора. */
export function SettingsForm({ isAvailable, latencyMs, maxLatencyMs, timeoutMs }: Props) {
  const [available, setAvailable] = useState(isAvailable);
  const [latency, setLatency] = useState(String(latencyMs));
  const [isPending, startTransition] = useTransition();

  const latencyValue = Number(latency);
  const latencyValid = /^\d+$/.test(latency.trim()) && latencyValue <= maxLatencyMs;
  const dirty = available !== isAvailable || latencyValue !== latencyMs;

  const save = (next: { isAvailable: boolean; latencyMs: number }) => {
    startTransition(async () => {
      try {
        const result = await saveSettingsAction(next);
        if (result.ok) {
          toast.success(result.message ?? "Настройки записаны");
        } else {
          toast.error(result.error);
          setAvailable(isAvailable);
        }
      } catch {
        toast.error("Не удалось записать настройки: проверьте соединение и повторите");
        setAvailable(isAvailable);
      }
    });
  };

  const toggle = () => {
    const next = !available;
    setAvailable(next);
    save({ isAvailable: next, latencyMs: latencyValid ? latencyValue : latencyMs });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!latencyValid) {
          toast.error(`Задержка — целое число от 0 до ${maxLatencyMs} мс`);
          return;
        }
        save({ isAvailable: available, latencyMs: latencyValue });
      }}
    >
      <CommandBar>
        <CommandButton type="submit" primary disabled={isPending || !dirty}>
          {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          Записать
        </CommandButton>
        <span className="text-onec-muted">Переключатель доступности записывается сразу</span>
      </CommandBar>

      <div className="grid max-w-3xl gap-3 border border-onec-panel-border bg-onec-panel p-3">
        <div className="flex items-center gap-3">
          <span className="w-44 shrink-0 text-onec-muted">База доступна для обмена:</span>
          <button
            type="button"
            role="switch"
            aria-checked={available}
            aria-label="База доступна для обмена"
            disabled={isPending}
            onClick={toggle}
            className={cn(
              "relative h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors disabled:cursor-wait",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-onec-header-border",
              available ? "border-[#2e7d32] bg-[#43a047]" : "border-[#9a9a9a] bg-[#c8c8c8]",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0.5 left-0.5 size-[18px] rounded-full bg-white shadow-sm transition-transform",
                available && "translate-x-5",
              )}
            />
          </button>
          <span className={cn("font-bold", available ? "text-[#2e7d32]" : "text-[#b3261e]")}>
            {available ? "Доступна — API принимает запросы" : "Недоступна — API отвечает 503"}
          </span>
        </div>

        <div className="flex items-start gap-3">
          <label htmlFor="latency" className="w-44 shrink-0 pt-1 text-onec-muted">
            Задержка ответа, мс:
          </label>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                id="latency"
                inputMode="numeric"
                value={latency}
                disabled={isPending}
                onChange={(event) => setLatency(event.target.value)}
                aria-invalid={!latencyValid}
                className={cn(
                  "h-7 w-24 border bg-white px-2 text-right tabular outline-none focus:border-onec-header-border",
                  latencyValid ? "border-[#b4b4b4]" : "border-[#b3261e]",
                )}
              />
              {LATENCY_PRESETS.map((preset) => (
                <CommandButton key={preset} disabled={isPending} onClick={() => setLatency(String(preset))}>
                  {preset}
                </CommandButton>
              ))}
            </div>
            <p className="mt-1 text-[12px] text-onec-muted">
              От 0 до {maxLatencyMs} мс. Сайт ждёт ответа {timeoutMs / 1000} с: задержка больше этого значения
              показывает сценарий «1С не ответила вовремя».
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
