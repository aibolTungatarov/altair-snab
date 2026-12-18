import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { Money } from "@/components/shared/Money";
import { CtaBanner } from "@/components/site/CtaBanner";
import { Faq } from "@/components/site/Faq";
import { PageIntro } from "@/components/site/PageIntro";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteIcon } from "@/components/site/SiteIcon";
import {
  COMPANY_FACTS,
  DISCOUNT_TIERS,
  ONBOARDING_STEPS,
  PARTNER_BENEFITS,
  PARTNER_CONDITIONS,
  PARTNER_FAQ,
} from "@/components/site/content";
import { Button } from "@/components/ui/button";
import { COMPANY_INFO } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { partnerPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Партнёрам",
  description:
    "Условия партнёрства «Альтаир Снаб»: скидка от 5 до 15 % от РРЦ, отгрузка в день заказа, отсрочка платежа и личный кабинет с обменом с 1С.",
};

const EXAMPLE_PRICE = 11_450;

export default function PartnersPage() {
  return (
    <>
      <PageIntro
        crumb="Партнёрам"
        eyebrow="Партнёрская программа"
        title="Закупайте по своей цене — без звонков и пересылки заявок"
        description="Партнёр получает постоянную скидку от РРЦ, доступ к остаткам склада и кабинет, из которого заказы сразу уходят в нашу 1С."
      >
        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
          <Button asChild variant="brand" size="xl">
            <Link href="/register">
              Подать заявку
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            size="xl"
            variant="outline"
            className="border-white/25 bg-transparent text-white shadow-none hover:bg-white/10 hover:text-white"
          >
            <Link href="/login">Войти в кабинет</Link>
          </Button>
        </div>
      </PageIntro>

      {/* Условия */}
      <section className="container-page py-16 sm:py-24">
        <SectionHeading eyebrow="Условия" title="Коротко о том, как мы работаем" />
        <dl className="mt-10 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PARTNER_CONDITIONS.map((item) => (
            <div key={item.title} className="flex flex-col gap-2 bg-card p-6">
              <dt className="font-heading text-base font-bold text-navy-900">{item.title}</dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Уровни скидок */}
      <section id="discounts" className="scroll-mt-20 border-y bg-card">
        <div className="container-page py-16 sm:py-24">
          <SectionHeading
            eyebrow="Уровни скидок"
            title="Чем больше оборот — тем ниже цена"
            description="Скидка считается от рекомендованной розничной цены и применяется ко всему каталогу. Уровень пересматриваем раз в квартал."
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DISCOUNT_TIERS.map((tier) => (
              <li
                key={tier.name}
                className={cn(
                  "relative flex flex-col gap-5 rounded-xl border p-6",
                  tier.featured ? "border-navy-900 bg-navy-900 text-white" : "bg-background",
                )}
              >
                {tier.featured ? (
                  <span className="absolute -top-3 left-6 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white">
                    Чаще всего
                  </span>
                ) : null}
                <div>
                  <p className={cn("text-sm font-semibold", tier.featured ? "text-white/70" : "text-muted-foreground")}>
                    {tier.name}
                  </p>
                  <p
                    className={cn(
                      "mt-1 font-heading text-[40px] leading-none font-extrabold",
                      tier.featured ? "text-brand" : "text-navy-900",
                    )}
                  >
                    {tier.discount}
                  </p>
                  <p className={cn("mt-2 text-sm", tier.featured ? "text-white/80" : "text-foreground")}>{tier.turnover}</p>
                </div>
                <ul className={cn("flex flex-col gap-2.5 border-t pt-5 text-sm", tier.featured ? "border-white/15" : "")}>
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Check
                        className={cn("mt-0.5 size-4 shrink-0", tier.featured ? "text-brand" : "text-success")}
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span className={tier.featured ? "text-white/85" : "text-foreground/85"}>{perk}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-4 rounded-xl border border-dashed bg-background p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <p className="text-sm text-muted-foreground">
              Пример: перфоратор Вектра ПЭ-800 с РРЦ <Money value={EXAMPLE_PRICE} className="font-semibold text-foreground" />
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:flex sm:flex-wrap">
              {[5, 8, 12, 15].map((d) => (
                <li key={d} className="flex items-baseline gap-2">
                  <span className="text-muted-foreground">−{d} %</span>
                  <Money value={partnerPrice(EXAMPLE_PRICE, d)} className="font-semibold text-navy-900" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Что получает партнёр */}
      <section className="container-page py-16 sm:py-24">
        <SectionHeading eyebrow="Что вы получаете" title="Не только скидка" />
        <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_BENEFITS.map((benefit) => (
            <li key={benefit.title} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-hover">
                <SiteIcon name={benefit.icon} className="size-5" />
              </span>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-bold text-navy-900">{benefit.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Шаги */}
      <section className="border-y bg-card">
        <div className="container-page grid grid-cols-1 *:min-w-0 gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <SectionHeading
            eyebrow="Подключение"
            className="lg:sticky lg:top-24 lg:self-start"
          title="Четыре шага до первого заказа"
            description={`Минимальная сумма заказа — ${formatMoney(COMPANY_FACTS.minOrder)}. Договор подписываем после одобрения заявки, можно через ЭДО.`}
          />
          <ol className="flex flex-col">
            {ONBOARDING_STEPS.map((step, index) => (
              <li key={step.title} className="relative flex gap-5 pb-8 last:pb-0">
                {index < ONBOARDING_STEPS.length - 1 ? (
                  <span className="absolute top-11 bottom-1 left-5 w-px bg-border" aria-hidden="true" />
                ) : null}
                <span
                  className={cn(
                    "relative flex size-10 shrink-0 items-center justify-center rounded-full font-heading text-sm font-extrabold",
                    index === ONBOARDING_STEPS.length - 1 ? "bg-brand text-white" : "border-2 border-navy-900 bg-card text-navy-900",
                  )}
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1.5">
                  <h3 className="text-lg font-bold text-navy-900">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-page grid grid-cols-1 *:min-w-0 scroll-mt-20 gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <SectionHeading
          eyebrow="Вопросы"
          className="lg:sticky lg:top-24 lg:self-start"
          title="Частые вопросы"
          description={
            <>
              Не нашли ответ? Позвоните{" "}
              <a href={COMPANY_INFO.phoneHref} className="font-semibold whitespace-nowrap text-link hover:underline">
                {COMPANY_INFO.phone}
              </a>{" "}
              или{" "}
              <Link href="/contacts" className="font-semibold text-link hover:underline">
                напишите нам
              </Link>
              .
            </>
          }
        />
        <Faq items={PARTNER_FAQ} />
      </section>

      <CtaBanner
        className="pb-16 sm:pb-24"
        title="Готовы начать?"
        text="Заполните заявку — это займёт три минуты. Ответим в течение рабочего дня и откроем доступ к кабинету."
      />
    </>
  );
}
