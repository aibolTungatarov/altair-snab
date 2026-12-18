"use client";

import { useState, useTransition } from "react";
import { Ban, CheckCheck, ClipboardCheck, Loader2, Send, Truck } from "lucide-react";
import { toast } from "sonner";

import { resendOrderStatusAction, runOrderCommandAction } from "@/app/1c/actions";
import { CommandButton, CommandSeparator } from "@/components/onec/ui";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { commandAllowed, ORDER_COMMANDS, type OrderCommand } from "@/lib/onec/orders";
import type { ActionResult, OnecOrderStatus } from "@/lib/types";

const ICONS: Record<OrderCommand, React.ReactNode> = {
  take: <ClipboardCheck aria-hidden="true" />,
  ship: <Truck aria-hidden="true" />,
  close: <CheckCheck aria-hidden="true" />,
  cancel: <Ban aria-hidden="true" />,
};

type Props = { orderRef: string; number: string; status: OnecOrderStatus };

/** Панель команд документа «Заказ клиента»: каждая команда меняет документ и передаёт статус на сайт. */
export function OrderCommands({ orderRef, number, status }: Props) {
  const [isPending, startTransition] = useTransition();
  const [running, setRunning] = useState<OrderCommand | "resend" | null>(null);

  const report = (result: ActionResult) => {
    if (result.ok) toast.success(result.message ?? "Статус передан на сайт");
    else toast.error(result.error);
  };

  const run = (command: OrderCommand) =>
    new Promise<void>((resolve) => {
      setRunning(command);
      startTransition(async () => {
        try {
          report(await runOrderCommandAction(orderRef, command));
        } catch {
          toast.error("Не удалось выполнить команду: проверьте соединение и повторите");
        } finally {
          setRunning(null);
          resolve();
        }
      });
    });

  const resend = () => {
    setRunning("resend");
    startTransition(async () => {
      try {
        report(await resendOrderStatusAction(orderRef));
      } catch {
        toast.error("Не удалось передать статус: проверьте соединение и повторите");
      } finally {
        setRunning(null);
      }
    });
  };

  const primary = (["take", "ship", "close"] as const).find((command) => commandAllowed(command, status));
  const spinner = <Loader2 className="animate-spin" aria-hidden="true" />;

  return (
    <>
      {(["take", "ship", "close"] as const).map((command) => (
        <CommandButton
          key={command}
          primary={command === primary}
          disabled={isPending || !commandAllowed(command, status)}
          onClick={() => void run(command)}
        >
          {running === command ? spinner : ICONS[command]}
          {ORDER_COMMANDS[command].label}
        </CommandButton>
      ))}
      <ConfirmDialog
        trigger={
          <CommandButton disabled={isPending || !commandAllowed("cancel", status)}>
            {running === "cancel" ? spinner : ICONS.cancel}
            {ORDER_COMMANDS.cancel.label}
          </CommandButton>
        }
        title={`Отменить заказ ${number}?`}
        description="Документ получит статус «Отменён», партнёр увидит отмену в кабинете. Вернуть заказ в работу будет нельзя."
        confirmLabel="Отменить заказ"
        cancelLabel="Не отменять"
        destructive
        onConfirm={() => run("cancel")}
      />
      <CommandSeparator />
      <CommandButton
        disabled={isPending || status === "new"}
        onClick={resend}
        title="Повторно отправить текущий статус документа на сайт"
      >
        {running === "resend" ? spinner : <Send aria-hidden="true" />}
        Передать статус на сайт
      </CommandButton>
    </>
  );
}
