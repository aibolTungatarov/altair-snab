"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getApprovedPartner } from "@/lib/auth";
import { addProductsToCart } from "@/lib/cart/mutations";
import { ORDER_CANCELLABLE_STATUSES } from "@/lib/constants";
import { sendOrderToOneC } from "@/lib/exchange";
import { formatCount } from "@/lib/format";
import { minDesiredDate } from "@/lib/orders/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Order } from "@/lib/types";
import { checkoutSchema, uuidSchema } from "@/lib/validators";

const NO_ACCESS = "Сессия истекла или доступ к кабинету закрыт. Войдите снова.";

export type CheckoutState = ActionResult<undefined> | null;

/**
 * Оформление заказа: проверка партнёра → zod → create_order_from_cart (одна транзакция, корзина очищается)
 * → передача в 1С (ждём результат) → переход на страницу заказа с итогом передачи.
 */
export async function checkoutAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };

  const parsed = checkoutSchema.safeParse({
    deliveryAddress: formData.get("deliveryAddress") ?? "",
    desiredDate: formData.get("desiredDate") ?? "",
    comment: formData.get("comment") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Проверьте поля формы", fieldErrors };
  }

  const { deliveryAddress, desiredDate, comment } = parsed.data;
  if (desiredDate && desiredDate < minDesiredDate()) {
    return {
      ok: false,
      error: "Проверьте поля формы",
      fieldErrors: { desiredDate: "Желаемая дата — не раньше завтрашнего дня" },
    };
  }

  const admin = createAdminClient();
  const { data: orderId, error } = await admin.rpc("create_order_from_cart", {
    p_user: user.id,
    p_comment: comment || null,
    p_delivery_address: deliveryAddress,
    p_desired_date: desiredDate || null,
  });

  if (error || typeof orderId !== "string") {
    revalidatePath("/portal", "layout");
    if (error?.message?.includes("Корзина пуста")) {
      return {
        ok: false,
        error: "Корзина пуста — возможно, заказ уже отправлен. Проверьте раздел «Заказы».",
      };
    }
    if (error?.message?.includes("не одобрена")) {
      return { ok: false, error: "Компания не одобрена: оформление заказов недоступно" };
    }
    return { ok: false, error: "Не удалось оформить заказ. Попробуйте ещё раз." };
  }

  const result = await sendOrderToOneC(orderId);

  revalidatePath("/portal", "layout");
  redirect(`/portal/orders/${orderId}?created=${result.ok ? "synced" : "delayed"}`);
}

/** Отмена заказа партнёром — только в статусах «Новый» и «Принят в 1С». */
export async function cancelOrderAction(orderId: string): Promise<ActionResult> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };
  if (!uuidSchema.safeParse(orderId).success) return { ok: false, error: "Заказ не найден" };

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, number, status, company_id")
    .eq("id", orderId)
    .maybeSingle<Pick<Order, "id" | "number" | "status" | "company_id">>();
  if (!order || order.company_id !== user.company.id) return { ok: false, error: "Заказ не найден" };
  if (!ORDER_CANCELLABLE_STATUSES.includes(order.status)) {
    return { ok: false, error: "Этот заказ уже в работе — отменить его можно только через менеджера" };
  }

  // Условное обновление: если статус успел измениться (вебхук из 1С), отмена не пройдёт.
  const { data: updated, error } = await admin
    .from("orders")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", order.id)
    .eq("company_id", user.company.id)
    .in("status", ORDER_CANCELLABLE_STATUSES)
    .select("id");
  if (error) return { ok: false, error: "Не удалось отменить заказ. Попробуйте ещё раз." };
  if (!updated || updated.length === 0) {
    revalidatePath(`/portal/orders/${order.id}`);
    return { ok: false, error: "Статус заказа изменился — отменить его уже нельзя" };
  }

  const { error: historyError } = await admin.from("order_status_history").insert({
    order_id: order.id,
    status: "cancelled",
    source: "portal",
    actor: user.profile.full_name,
    comment: "Заказ отменён в кабинете партнёра",
  });

  revalidatePath("/portal", "layout");
  if (historyError) return { ok: true, message: `Заказ ${order.number} отменён, но запись в истории не сохранилась` };
  return { ok: true, message: `Заказ ${order.number} отменён` };
}

/** Повторить заказ: позиции снова в корзину с учётом активности товаров, кратности и остатков. */
export async function repeatOrderAction(orderId: string): Promise<ActionResult<{ added: number; total: number }>> {
  const user = await getApprovedPartner();
  if (!user) return { ok: false, error: NO_ACCESS };
  if (!uuidSchema.safeParse(orderId).success) return { ok: false, error: "Заказ не найден" };

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("company_id", user.company.id)
    .maybeSingle<{ id: string }>();
  if (!order) return { ok: false, error: "Заказ не найден" };

  const { data: items, error } = await supabase
    .from("order_items")
    .select("product_id, qty")
    .eq("order_id", order.id)
    .order("line_no", { ascending: true })
    .returns<Array<{ product_id: string | null; qty: number }>>();
  if (error) return { ok: false, error: "Не удалось прочитать позиции заказа" };

  const total = items?.length ?? 0;
  const linked = (items ?? []).filter((item): item is { product_id: string; qty: number } => Boolean(item.product_id));

  let outcomes;
  try {
    outcomes = await addProductsToCart(
      user.id,
      linked.map((item) => ({ productId: item.product_id, qty: item.qty })),
    );
  } catch {
    return { ok: false, error: "Не удалось добавить товары в корзину. Попробуйте ещё раз." };
  }
  revalidatePath("/portal", "layout");

  const added = outcomes.filter((o) => !o.reason).length;
  const limited = outcomes.filter((o) => !o.reason && o.limited).length;
  if (added === 0) {
    return { ok: false, error: "Ни одну позицию заказа сейчас нельзя добавить: товаров нет в наличии или они сняты с продажи" };
  }
  const parts = [
    added === total
      ? `В корзину добавлены все позиции: ${formatCount(added, ["позиция", "позиции", "позиций"])}`
      : `В корзину добавлено ${added} из ${formatCount(total, ["позиции", "позиций", "позиций"])} — остальные сейчас недоступны`,
  ];
  if (limited > 0) parts.push(`количество части товаров ограничено остатком`);
  return { ok: true, data: { added, total }, message: parts.join("; ") };
}
