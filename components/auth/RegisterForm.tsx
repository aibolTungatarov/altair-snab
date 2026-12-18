"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Loader2, TriangleAlert } from "lucide-react";
import { useForm } from "react-hook-form";

import { registerAction } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BUSINESS_TYPES } from "@/lib/constants";
import { REGISTER_COMPANY_FIELDS, registerSchema, type RegisterInput, type RegisterValues } from "@/lib/validators";

const STEPS = ["Компания", "Контактное лицо"] as const;

const DEFAULTS: RegisterInput = {
  companyName: "",
  inn: "",
  kpp: "",
  legalAddress: "",
  city: "",
  businessType: "" as RegisterInput["businessType"],
  website: "",
  comment: "",
  fullName: "",
  jobTitle: "",
  phone: "",
  email: "",
  password: "",
  passwordConfirm: "",
  consent: false,
};

export function RegisterForm() {
  const [step, setStep] = useState<0 | 1>(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<RegisterInput, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: DEFAULTS,
    mode: "onTouched",
  });

  async function goNext() {
    const valid = await form.trigger(REGISTER_COMPANY_FIELDS, { shouldFocus: true });
    if (valid) {
      setError(null);
      setStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function onSubmit() {
    setError(null);
    startTransition(async () => {
      const result = await registerAction(form.getValues());
      if (result && !result.ok) {
        setError(result.error);
        const fields = Object.entries(result.fieldErrors ?? {});
        for (const [name, message] of fields) {
          form.setError(name as keyof RegisterInput, { type: "server", message });
        }
        if (fields.some(([name]) => (REGISTER_COMPANY_FIELDS as string[]).includes(name))) setStep(0);
      }
    });
  }

  return (
    <Form {...form}>
      <ol className="mb-6 flex items-center gap-3" aria-label="Шаги заявки">
        {STEPS.map((label, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li key={label} className="flex flex-1 items-center gap-2.5" aria-current={current ? "step" : undefined}>
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                  done && "bg-success text-white",
                  current && "bg-primary text-primary-foreground",
                  !done && !current && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
              </span>
              <span className={cn("text-sm font-medium", current ? "text-foreground" : "text-muted-foreground")}>{label}</span>
              {index < STEPS.length - 1 ? <span className="ml-1 h-px flex-1 bg-border" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>

      <form onSubmit={form.handleSubmit(onSubmit)} className="rounded-xl border bg-card p-5 sm:p-6" noValidate>
        {error ? (
          <Alert variant="destructive" className="mb-4">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className={cn("flex-col gap-4", step === 0 ? "flex" : "hidden")}>
          <FormField
            control={form.control}
            name="companyName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Название компании</FormLabel>
                <FormControl>
                  <Input placeholder="ООО «ТехноДом»" autoComplete="organization" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="inn"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ИНН</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" maxLength={12} placeholder="10 или 12 цифр" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="kpp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    КПП <span className="font-normal text-muted-foreground">— если есть</span>
                  </FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" maxLength={9} placeholder="9 цифр" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="legalAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Юридический адрес</FormLabel>
                <FormControl>
                  <Input placeholder="Индекс, город, улица, дом, офис" autoComplete="street-address" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Город</FormLabel>
                  <FormControl>
                    <Input placeholder="Казань" autoComplete="address-level2" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="businessType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Тип деятельности</FormLabel>
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="h-11 w-full data-[size=default]:h-11" onBlur={field.onBlur}>
                        <SelectValue placeholder="Выберите" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BUSINESS_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Сайт <span className="font-normal text-muted-foreground">— необязательно</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder="company.ru" autoComplete="url" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="comment"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Комментарий <span className="font-normal text-muted-foreground">— необязательно</span>
                </FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="Чем занимаетесь, какие товары и объёмы интересуют" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="button" size="xl" className="mt-1 w-full" onClick={goNext}>
            Далее
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>

        <div className={cn("flex-col gap-4", step === 1 ? "flex" : "hidden")}>
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Фамилия и имя</FormLabel>
                <FormControl>
                  <Input placeholder="Иванов Сергей" autoComplete="name" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="jobTitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Должность <span className="font-normal text-muted-foreground">— необязательно</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Менеджер по закупкам" autoComplete="organization-title" className="h-11" {...field} />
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
                    <Input type="tel" inputMode="tel" placeholder="+7 (900) 000-00-00" autoComplete="tel" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input type="email" inputMode="email" placeholder="name@company.ru" autoComplete="email" className="h-11" {...field} />
                </FormControl>
                <FormDescription>Будет логином для входа в кабинет.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Пароль</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" className="h-11" {...field} />
                  </FormControl>
                  <FormDescription>Не короче 8 символов, буквы и цифры.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="passwordConfirm"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Пароль ещё раз</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                    Согласен на обработку персональных данных для рассмотрения заявки
                  </FormLabel>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="mt-1 flex flex-col-reverse gap-3 sm:flex-row">
            <Button type="button" variant="outline" size="xl" onClick={() => setStep(0)} disabled={isPending}>
              <ArrowLeft aria-hidden="true" />
              Назад
            </Button>
            <Button type="submit" variant="brand" size="xl" className="flex-1" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Отправить заявку
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
