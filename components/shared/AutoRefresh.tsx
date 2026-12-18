"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { cn } from "@/lib/utils";
import { AUTO_REFRESH_MS } from "@/lib/constants";

type AutoRefreshProps = {
  /** Период обновления, мс. По умолчанию 5 с. */
  intervalMs?: number;
  /** false — приостановить (например, пока открыт диалог). */
  enabled?: boolean;
  /** Показать индикатор «Обновляется автоматически». */
  showIndicator?: boolean;
  label?: string;
  className?: string;
};

/**
 * Перезапрашивает серверные данные текущей страницы (router.refresh) по таймеру.
 * Не работает, пока вкладка скрыта; при возврате на вкладку обновляет сразу.
 */
export function AutoRefresh({
  intervalMs = AUTO_REFRESH_MS,
  enabled = true,
  showIndicator = true,
  label = "Обновляется автоматически",
  className,
}: AutoRefreshProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [visible, setVisible] = useState(true);
  const pendingRef = useRef(false);

  useEffect(() => {
    pendingRef.current = isPending;
  }, [isPending]);

  useEffect(() => {
    if (!enabled) return;

    const refresh = () => {
      if (document.visibilityState !== "visible" || pendingRef.current) return;
      startTransition(() => router.refresh());
    };
    const onVisibility = () => {
      const isVisible = document.visibilityState === "visible";
      setVisible(isVisible);
      if (isVisible) refresh();
    };

    const timer = window.setInterval(refresh, Math.max(1000, intervalMs));
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, intervalMs, router]);

  if (!showIndicator) return null;

  const active = enabled && visible;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}
      title={`Данные обновляются каждые ${Math.round(intervalMs / 1000)} с`}
    >
      <RefreshCw className={cn("size-3.5", isPending && "animate-spin")} aria-hidden="true" />
      {active ? label : "Автообновление на паузе"}
    </span>
  );
}
