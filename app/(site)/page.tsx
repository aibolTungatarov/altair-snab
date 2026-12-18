import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";

import { CategoryIcon } from "@/components/shared/ProductImage";
import { CabinetPreview } from "@/components/site/CabinetPreview";
import { CtaBanner } from "@/components/site/CtaBanner";
import { GridPattern } from "@/components/site/GridPattern";
import { HeroVisual } from "@/components/site/HeroVisual";
import { ProductCard } from "@/components/site/ProductCard";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteIcon } from "@/components/site/SiteIcon";
import { FOUNDED_YEAR, HOME_STATS, ONBOARDING_STEPS, PARTNER_BENEFITS } from "@/components/site/content";
import { getCategories, getPopularProducts } from "@/components/site/queries";
import { Button } from "@/components/ui/button";
import { getCurrentUser, isApprovedPartner } from "@/lib/auth";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";
import { formatCount, formatPercent } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — оптовые поставки инструмента и крепежа` },
  description: SITE_DESCRIPTION,
};

const HERO_POINTS = ["Скидка до 15 % от РРЦ", "Отгрузка в день заказа", "Заказы сразу в 1С"];

export default async function HomePage() {
  const [categories, popular, user] = await Promise.all([getCategories(), getPopularProducts(8), getCurrentUser()]);
  const discount = isApprovedPartner(user) ? (user?.company?.discount_percent ?? null) : null;

  return (
    <>
      {/* Первый экран */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <GridPattern />
        <div className="pointer-events-none absolute -top-40 right-[-10%] size-[520px] rounded-full bg-navy-700/40 blur-3xl" aria-hidden="true" />
        <div className="container-page relative grid grid-cols-1 *:min-w-0 items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
          <div className="flex flex-col items-start gap-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
              Оптовый склад в Казани с {FOUNDED_YEAR} года
            </p>
            <h1 className="text-[34px] leading-[1.08] font-extrabold sm:text-5xl lg:text-[56px]">
              Инструмент и крепёж оптом <span className="text-brand">по цене партнёра</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Поставляем электроинструмент, крепёж и расходные материалы магазинам и подрядчикам. В личном кабинете —
              ваши цены, остатки склада и заказы, которые сразу попадают в нашу 1С.
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild variant="brand" size="xl">
                <Link href={discount !== null ? "/portal" : "/register"}>
                  {discount !== null ? "Перейти в кабинет" : "Стать партнёром"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="xl"
                variant="outline"
                className="border-white/25 bg-transparent text-white shadow-none hover:bg-white/10 hover:text-white"
              >
                <Link href="/catalog">Смотреть каталог</Link>
              </Button>
            </div>
            <ul className="flex flex-col gap-2 pt-2 text-sm text-white/75 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {HERO_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <Check className="size-4 text-brand" strokeWidth={2.5} aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Полоса цифр */}
      <section aria-label="Компания в цифрах" className="border-b bg-card">
        <dl className="container-page grid grid-cols-2 gap-px bg-border px-0! lg:grid-cols-4">
          {HOME_STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1 bg-card px-4 py-6 sm:px-8 sm:py-8">
              <dt className="order-2 text-sm font-medium text-foreground">{stat.label}</dt>
              <dd className="order-1 font-heading text-2xl font-extrabold text-navy-900 sm:text-[32px]">{stat.value}</dd>
              {stat.hint ? <dd className="order-3 hidden text-xs leading-relaxed text-muted-foreground sm:block">{stat.hint}</dd> : null}
            </div>
          ))}
        </dl>
      </section>

      {/* Категории */}
      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Ассортимент"
          title="Всё для стройки и ремонта — со своего склада"
          description="Шесть направлений, которые закрывают типовую закупку магазина или бригады. Каждая позиция из каталога лежит у нас на складе."
          action={
            <Button asChild variant="outline" size="lg">
              <Link href="/catalog">
                Весь каталог
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/catalog?category=${category.slug}`}
                className="group flex h-full items-start gap-4 rounded-xl border bg-card p-5 transition-colors outline-none hover:border-navy-700/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-6"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800 transition-colors group-hover:bg-brand-soft group-hover:text-brand-hover">
                  <CategoryIcon categorySlug={category.slug} icon={category.icon} className="size-6" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-heading text-lg font-bold text-navy-900">{category.name}</span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
                      aria-hidden="true"
                    />
                  </span>
                  {category.description ? (
                    <span className="text-sm leading-relaxed text-muted-foreground">{category.description}</span>
                  ) : null}
                  <span className="mt-2 text-xs font-medium text-navy-700">
                    {formatCount(category.productCount, ["товар", "товара", "товаров"])}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Как начать работать */}
      <section className="border-y bg-card">
        <div className="container-page py-16 sm:py-24">
          <SectionHeading
            eyebrow="Подключение"
            title="Как начать работать"
            description="От заявки до первого заказа — обычно один рабочий день. Звонить и отправлять реквизиты по почте не нужно."
          />
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {ONBOARDING_STEPS.map((step, index) => (
              <li key={step.title} className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      index === ONBOARDING_STEPS.length - 1
                        ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-heading text-sm font-extrabold text-white"
                        : "flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-navy-900 font-heading text-sm font-extrabold text-navy-900"
                    }
                  >
                    {index + 1}
                  </span>
                  {index < ONBOARDING_STEPS.length - 1 ? (
                    <span className="hidden h-px flex-1 bg-[repeating-linear-gradient(to_right,var(--border)_0_6px,transparent_6px_12px)] lg:block" aria-hidden="true" />
                  ) : null}
                </div>
                <h3 className="text-lg font-bold text-navy-900">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Преимущества */}
      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Партнёрам"
          title="Почему с нами удобно работать"
          description="Мы убрали из закупки всё, что отнимает время: звонки с уточнением цен, пересылку заявок и ожидание счёта."
          action={
            <Button asChild variant="outline" size="lg">
              <Link href="/partners">
                Условия и скидки
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        <ul className="mt-10 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_BENEFITS.map((benefit) => (
            <li key={benefit.title} className="flex flex-col gap-3 bg-card p-6 sm:p-7">
              <span className="flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand-hover">
                <SiteIcon name={benefit.icon} className="size-5" />
              </span>
              <h3 className="text-lg font-bold text-navy-900">{benefit.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Превью кабинета */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <GridPattern />
        <div className="container-page relative grid grid-cols-1 *:min-w-0 items-center gap-12 py-16 sm:py-24 lg:grid-cols-[0.9fr_1.3fr] lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading
              tone="light"
              eyebrow="Кабинет партнёра"
              title="Закупка, которую видно целиком"
              description="Цены со скидкой, остатки, корзина и статусы заказов в одном окне. Номер документа в 1С и имя менеджера появляются сами."
            />
            <ul className="flex flex-col gap-3 text-sm text-white/80">
              {[
                "Таблица каталога с вашей ценой рядом с РРЦ",
                "Предупреждение, если в корзине больше, чем на складе",
                "История статусов по каждому заказу",
                "Повтор заказа в один клик",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/20 text-brand">
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div>
              <Button asChild variant="brand" size="xl">
                <Link href={discount !== null ? "/portal" : "/register"}>
                  {discount !== null ? "Открыть кабинет" : "Получить доступ"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
          <CabinetPreview />
        </div>
      </section>

      {/* Популярные товары */}
      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Каталог"
          title="Чаще всего берут партнёры"
          description={
            discount
              ? `Цены указаны с вашей скидкой ${formatPercent(discount)}.`
              : "Рекомендованные розничные цены. Партнёрам — специальные цены после регистрации."
          }
          action={
            <Button asChild variant="outline" size="lg">
              <Link href="/catalog">
                Открыть каталог
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {popular.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} discountPercent={discount} />
            </li>
          ))}
        </ul>
      </section>

      <CtaBanner className="pb-16 sm:pb-24" />
    </>
  );
}
