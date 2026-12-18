"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, RotateCw, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { resendOrderAction, retryExchangeAction } from "@/lib/admin/actions";

/** «Отправить в 1С повторно» в карточке заказа. */
export function ResendOrderButton({ orderId, orderNumber }: { orderId: string; orderNumber: string }) {
  const [isPending, startTransition] = useTransition();

  function resend() {
    startTransition(async () => {
      const result = await resendOrderAction(orderId);
      if (result.ok) toast.success(result.message ?? "Заказ передан в 1С", { description: orderNumber });
      else toast.error(result.error, { description: `Заказ ${orderNumber} сохранён на сайте, повторите позже.` });
    });
  }

  return (
    <Button onClick={resend} disabled={isPending} size="sm" variant="brand">
      {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
      {isPending ? "Отправляем…" : "Отправить в 1С повторно"}
    </Button>
  );
}

/** «Повторить» для записи журнала обмена со статусом «Ошибка». */
export function RetryExchangeButton({
  logId,
  openNewEntry = false,
  size = "sm",
}: {
  logId: string;
  /** После повтора открыть новую запись журнала. */
  openNewEntry?: boolean;
  size?: "sm" | "xs";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function retry() {
    startTransition(async () => {
      const result = await retryExchangeAction(logId);
      if (result.ok) {
        toast.success(result.message ?? "Операция повторена");
        if (openNewEntry && result.data?.logId) {
          const next = new URLSearchParams(searchParams.toString());
          next.set("log", result.data.logId);
          router.replace(`${pathname}?${next.toString()}`, { scroll: false });
        }
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Button onClick={retry} disabled={isPending} size={size} variant="outline">
      {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
      {isPending ? "Повторяем…" : "Повторить"}
    </Button>
  );
}
