"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { checkoutAction, type CheckoutState } from "@/lib/orders/actions";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  );
}

/** Оформление заказа: адрес, желаемая дата, комментарий → «Отправить заказ». Кнопка блокируется на время отправки. */
export function CheckoutForm({
  defaultAddress,
  minDate,
  disabled,
  busy,
}: {
  defaultAddress: string;
  /** Самая ранняя желаемая дата (завтра), «ГГГГ-ММ-ДД». */
  minDate: string;
  /** Нельзя оформить (корзина пуста). */
  disabled: boolean;
  /** Идёт изменение корзины — дождаться сохранения. */
  busy: boolean;
}) {
  const [state, formAction, isPending] = useActionState<CheckoutState, FormData>(checkoutAction, null);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  // Поля управляемые: React сбрасывает неуправляемые поля формы после завершения action.
  const [address, setAddress] = useState(defaultAddress);
  const [date, setDate] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (state && !state.ok) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="deliveryAddress">Адрес доставки</Label>
        <Textarea
          id="deliveryAddress"
          name="deliveryAddress"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          rows={3}
          required
          maxLength={300}
          aria-invalid={Boolean(fieldErrors?.deliveryAddress)}
          aria-describedby={fieldErrors?.deliveryAddress ? "deliveryAddress-error" : undefined}
          className="resize-none"
        />
        <FieldError id="deliveryAddress-error" message={fieldErrors?.deliveryAddress} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="desiredDate">Желаемая дата доставки</Label>
        <Input
          id="desiredDate"
          name="desiredDate"
          type="date"
          min={minDate}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-invalid={Boolean(fieldErrors?.desiredDate)}
          aria-describedby={fieldErrors?.desiredDate ? "desiredDate-error" : "desiredDate-hint"}
          className="h-10"
        />
        {fieldErrors?.desiredDate ? (
          <FieldError id="desiredDate-error" message={fieldErrors.desiredDate} />
        ) : (
          <p id="desiredDate-hint" className="text-xs text-muted-foreground">
            Необязательно. Не раньше завтрашнего дня.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="comment">Комментарий</Label>
        <Textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Например: позвонить за час до доставки"
          aria-invalid={Boolean(fieldErrors?.comment)}
          className="resize-none"
        />
        <FieldError id="comment-error" message={fieldErrors?.comment} />
      </div>

      <Button type="submit" variant="brand" size="xl" disabled={disabled || busy || isPending} className="w-full">
        {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        {isPending ? "Отправляем заказ…" : "Отправить заказ"}
      </Button>
      <p className="text-center text-xs text-muted-foreground" aria-live="polite">
        {isPending
          ? "Создаём заказ и передаём его в 1С — это займёт несколько секунд."
          : "После отправки заказ сразу уйдёт в 1С, статус появится на странице заказа."}
      </p>
    </form>
  );
}
