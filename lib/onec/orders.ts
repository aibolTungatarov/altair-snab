import type { OnecOrderStatus } from "@/lib/types";

/* Команды менеджера над документом «Заказ клиента» и допустимые переходы статусов. */

export type OrderCommand = "take" | "ship" | "close" | "cancel";

export const ORDER_COMMANDS: Record<
  OrderCommand,
  { label: string; from: OnecOrderStatus[]; to: OnecOrderStatus; comment: string }
> = {
  take: { label: "Взять в работу", from: ["new"], to: "in_progress", comment: "Заказ взят в работу" },
  ship: { label: "Отгрузить", from: ["in_progress"], to: "shipped", comment: "Заказ отгружен со склада" },
  close: { label: "Закрыть", from: ["shipped"], to: "completed", comment: "Заказ закрыт" },
  cancel: { label: "Отменить", from: ["new", "in_progress"], to: "cancelled", comment: "Заказ отменён менеджером" },
};

export const ORDER_COMMAND_KEYS = Object.keys(ORDER_COMMANDS) as OrderCommand[];

export function isOrderCommand(value: unknown): value is OrderCommand {
  return typeof value === "string" && value in ORDER_COMMANDS;
}

export function commandAllowed(command: OrderCommand, status: OnecOrderStatus): boolean {
  return ORDER_COMMANDS[command].from.includes(status);
}

/** Последний статус, о котором сайт нужно уведомить: `new` на сайт не передаётся. */
export function isReportableStatus(status: OnecOrderStatus): status is Exclude<OnecOrderStatus, "new"> {
  return status !== "new";
}
