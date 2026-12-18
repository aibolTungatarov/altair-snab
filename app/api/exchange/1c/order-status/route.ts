import { revalidatePath } from "next/cache";
import { z } from "zod";

import { EXCHANGE_ACTOR, ORDER_STATUS_META } from "@/lib/constants";
import { handleInbound, inboundError, type InboundOutcome } from "@/lib/exchange/inbound";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, Order, OrderStatus } from "@/lib/types";

/* 1С → сайт: смена статуса заказа (SPEC §7.3). */

const optionalText = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((value) => (value ? value : null));

const payloadSchema = z.object({
  ВнешнийИдентификатор: z.uuid(),
  Ref_Key: z.uuid().nullish(),
  Number: optionalText,
  Статус: z.enum(["in_progress", "shipped", "completed", "cancelled"]),
  Менеджер: optionalText,
  Комментарий: optionalText,
});

const FINAL_STATUSES: OrderStatus[] = ["completed", "cancelled"];

function revalidateOrderPages(orderId: string) {
  for (const path of [
    "/portal",
    "/portal/orders",
    `/portal/orders/${orderId}`,
    "/admin",
    "/admin/orders",
    `/admin/orders/${orderId}`,
  ]) {
    revalidatePath(path);
  }
}

function repeated(order: Pick<Order, "id" | "number">, status: OrderStatus): InboundOutcome {
  return {
    status: 200,
    body: { Результат: "ok", Заказ: order.number, Статус: status, Повтор: true },
    entityId: order.id,
    entityLabel: order.number,
  };
}

async function applyStatus(payload: Json): Promise<InboundOutcome> {
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path.join(".") || "тело запроса";
    return inboundError(400, `Некорректные данные: поле «${field}»`);
  }
  const data = parsed.data;
  const admin = createAdminClient();

  const { data: order, error: readError } = await admin
    .from("orders")
    .select("id, number, status, exchange_status, onec_ref, onec_number")
    .eq("id", data.ВнешнийИдентификатор)
    .maybeSingle<Pick<Order, "id" | "number" | "status" | "exchange_status" | "onec_ref" | "onec_number">>();
  if (readError) return inboundError(500, "Не удалось прочитать заказ");
  if (!order) return inboundError(404, "Заказ с таким внешним идентификатором не найден");

  const target = { entityId: order.id, entityLabel: order.number };
  if (order.status === data.Статус) return repeated(order, data.Статус);
  if (FINAL_STATUSES.includes(order.status)) {
    return inboundError(
      409,
      `Заказ ${order.number} на сайте уже в статусе «${ORDER_STATUS_META[order.status].label}» — статус не изменён`,
      target,
    );
  }

  const patch: Record<string, unknown> = { status: data.Статус };
  if (data.Менеджер) patch.manager_name = data.Менеджер;
  if (data.Ref_Key && !order.onec_ref) patch.onec_ref = data.Ref_Key;
  if (data.Number && !order.onec_number) patch.onec_number = data.Number;
  if (data.Ref_Key && order.exchange_status !== "synced") {
    patch.exchange_status = "synced";
    patch.exchange_error = null;
  }

  // Условие по прежнему статусу: из двух одновременных одинаковых вызовов историю запишет только один.
  const { data: updated, error: updateError } = await admin
    .from("orders")
    .update(patch)
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id")
    .returns<{ id: string }[]>();
  if (updateError) return inboundError(500, "Не удалось обновить заказ", target);

  if (!updated || updated.length === 0) {
    const { data: fresh } = await admin
      .from("orders")
      .select("status")
      .eq("id", order.id)
      .maybeSingle<{ status: OrderStatus }>();
    if (fresh?.status === data.Статус) return repeated(order, data.Статус);
    return inboundError(409, "Статус заказа изменился во время обработки — повторите передачу", target);
  }

  const { error: historyError } = await admin.from("order_status_history").insert({
    order_id: order.id,
    status: data.Статус,
    source: "1c",
    actor: data.Менеджер ?? EXCHANGE_ACTOR,
    comment: data.Комментарий,
  });
  revalidateOrderPages(order.id);
  if (historyError) return inboundError(500, "Статус обновлён, но не удалось записать историю", target);

  return {
    status: 200,
    body: { Результат: "ok", Заказ: order.number, Статус: data.Статус },
    ...target,
  };
}

export async function POST(request: Request) {
  return handleInbound(request, { operation: "order.status", entityType: "order" }, applyStatus);
}
