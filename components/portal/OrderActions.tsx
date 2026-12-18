"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { cancelOrderAction, repeatOrderAction } from "@/lib/orders/actions";
import { cn } from "@/lib/utils";

/** «Повторить заказ»: кладёт позиции в корзину и ведёт в неё. */
export function RepeatOrderButton({
  orderId,
  label = "Повторить заказ",
  variant = "outline",
  className,
}: {
  orderId: string;
  label?: string;
  variant?: "outline" | "default" | "brand" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function repeat() {
    startTransition(async () => {
      const result = await repeatOrderAction(orderId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Позиции добавлены в корзину", { description: result.message });
      router.push("/portal/cart");
    });
  }

  return (
    <Button type="button" variant={variant} onClick={repeat} disabled={isPending} className={cn(className)}>
      {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
      {label}
    </Button>
  );
}

/** «Отменить заказ» с подтверждением. */
export function CancelOrderButton({ orderId, orderNumber }: { orderId: string; orderNumber: string }) {
  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="outline" className="text-destructive hover:bg-danger-soft hover:text-destructive">
          <XCircle aria-hidden="true" />
          Отменить заказ
        </Button>
      }
      title={`Отменить заказ ${orderNumber}?`}
      description="Заказ получит статус «Отменён». Вернуть его в работу будет нельзя — при необходимости оформите новый."
      confirmLabel="Отменить заказ"
      cancelLabel="Не отменять"
      destructive
      onConfirm={async () => {
        const result = await cancelOrderAction(orderId);
        if (!result.ok) {
          toast.error(result.error);
          throw new Error(result.error);
        }
        toast.success(result.message ?? "Заказ отменён");
      }}
    />
  );
}
