"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updatePhoneAction } from "@/app/portal/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPhone, normalizePhone } from "@/lib/format";

/** Смена телефона контактного лица. */
export function PhoneForm({ phone }: { phone: string | null }) {
  const initial = phone ? formatPhone(phone) : "";
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unchanged = normalizePhone(value) !== null && normalizePhone(value) === normalizePhone(saved);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePhoneAction(value);
      if (!result.ok) {
        setError(result.fieldErrors?.phone ?? result.error);
        toast.error(result.error);
        return;
      }
      const formatted = formatPhone(result.data?.phone ?? value);
      setValue(formatted);
      setSaved(formatted);
      toast.success(result.message ?? "Телефон сохранён");
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5" noValidate>
      <Label htmlFor="profile-phone">Телефон</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="profile-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
          placeholder="+7 (900) 000-00-00"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "profile-phone-error" : "profile-phone-hint"}
          className="h-10 sm:max-w-xs"
        />
        <Button type="submit" disabled={isPending || unchanged} className="h-10">
          {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Сохранить
        </Button>
      </div>
      {error ? (
        <p id="profile-phone-error" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p id="profile-phone-hint" className="text-xs text-muted-foreground">
          По этому номеру менеджер свяжется с вами по заказам.
        </p>
      )}
    </form>
  );
}
