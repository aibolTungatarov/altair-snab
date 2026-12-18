"use client";

import { useState, useTransition, type BaseSyntheticEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { submitLeadAction, type LeadInput } from "@/app/(site)/contacts/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { leadSchema } from "@/lib/validators";

const EMPTY: LeadInput = { name: "", company: "", phone: "", email: "", message: "", consent: false };

/** Форма обращения на странице «Контакты»: валидация zod, поле-ловушка, защита от двойной отправки. */
export function LeadForm() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<LeadInput>({
    resolver: zodResolver(leadSchema),
    defaultValues: EMPTY,
  });

  function onSubmit(values: LeadInput, event?: BaseSyntheticEvent) {
    // Флаг на самом элементе формы: второй submit до перерисовки (двойной клик, Enter) отбрасывается.
    const formElement = event?.target instanceof HTMLFormElement ? event.target : null;
    if (formElement?.dataset.sending === "true") return;
    if (formElement) formElement.dataset.sending = "true";
    const trap = formElement?.elements.namedItem("website");
    const trapValue = trap instanceof HTMLInputElement ? trap.value : "";
    setError(null);
    startTransition(async () => {
      try {
        const result = await submitLeadAction(values, trapValue);
        if (result.ok) {
          const message = result.message ?? "Спасибо! Мы получили ваше обращение.";
          setSuccess(message);
          toast.success("Сообщение отправлено", { description: message });
          form.reset(EMPTY);
          return;
        }
        setError(result.error);
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          if (field in EMPTY) form.setError(field as keyof LeadInput, { message });
        }
      } catch {
        setError("Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.");
      } finally {
        if (formElement) delete formElement.dataset.sending;
      }
    });
  }

  if (success) {
    return (
      <div
        ref={(node) => node?.scrollIntoView({ block: "center", behavior: "smooth" })}
        className="flex flex-col items-start gap-4 rounded-xl border border-success/25 bg-success-soft p-6"
        role="status"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-white text-success">
          <CircleCheck className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="font-heading text-xl font-bold text-navy-900">Сообщение отправлено</p>
          <p className="mt-1 text-sm text-foreground/80">{success}</p>
        </div>
        <Button variant="outline" onClick={() => setSuccess(null)}>
          Написать ещё
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="relative flex flex-col gap-4" noValidate aria-busy={isPending}>
        {error ? (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Как к вам обращаться</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="Сергей Петров" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="company"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Компания <span className="font-normal text-muted-foreground">— необязательно</span>
                </FormLabel>
                <FormControl>
                  <Input autoComplete="organization" placeholder="ООО «Ремстрой»" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Телефон</FormLabel>
                <FormControl>
                  <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 (900) 000-00-00" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input type="email" inputMode="email" autoComplete="email" placeholder="name@company.ru" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">Достаточно телефона или e-mail — ответим удобным способом.</p>

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Сообщение</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  placeholder="Например: нужен счёт на 20 перфораторов SDS-plus с доставкой в Набережные Челны"
                  className="min-h-32 resize-y"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="lead-website">Сайт компании</label>
          <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>

        <FormField
          control={form.control}
          name="consent"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-start gap-3">
                <FormControl>
                  <Checkbox
                    checked={field.value === true}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    onBlur={field.onBlur}
                    className="mt-0.5"
                  />
                </FormControl>
                <FormLabel className="text-sm leading-snug font-normal text-muted-foreground">
                  Согласен на обработку персональных данных, чтобы со мной связались по обращению
                </FormLabel>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" variant="brand" size="xl" disabled={isPending} className="mt-1 w-full sm:w-fit">
          {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {isPending ? "Отправляем…" : "Отправить сообщение"}
        </Button>
      </form>
    </Form>
  );
}
