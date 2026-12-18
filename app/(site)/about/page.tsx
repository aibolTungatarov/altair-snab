import type { Metadata } from "next";

import { CtaBanner } from "@/components/site/CtaBanner";
import { PageIntro } from "@/components/site/PageIntro";
import { Requisites } from "@/components/site/Requisites";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteIcon } from "@/components/site/SiteIcon";
import { WarehousePlan } from "@/components/site/WarehousePlan";
import { COMPANY_FACTS, FOUNDED_YEAR, HISTORY, LOGISTICS } from "@/components/site/content";
import { COMPANY_INFO } from "@/lib/constants";

export const metadata: Metadata = {
  title: "О компании",
  description: `«Альтаир Снаб» — оптовый поставщик инструмента и крепежа из Казани с ${FOUNDED_YEAR} года: собственный склад ${COMPANY_FACTS.warehouseArea}, ${COMPANY_FACTS.partners} партнёров в ${COMPANY_FACTS.regions} регионах.`,
};

const FACTS = [
  { value: COMPANY_FACTS.partners, label: "партнёров — магазины, подрядчики и интернет-магазины" },
  { value: COMPANY_FACTS.regions, label: "регионов, куда мы отгружаем каждый месяц" },
  { value: COMPANY_FACTS.warehouseArea, label: "склад в Казани с тремя погрузочными доками" },
  { value: "86", label: "сотрудников, из них 14 — в отделе продаж" },
];

const BRANDS = [
  { name: "Альтаир", note: "собственная марка" },
  { name: "Норд", note: "аккумуляторный инструмент" },
  { name: "Вектра", note: "перфораторы и измерения" },
  { name: "Байкал-Про", note: "пилы и защита" },
  { name: "Сокол", note: "ручной инструмент" },
  { name: "Гранит", note: "слесарный инструмент" },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        crumb="О компании"
        eyebrow="О компании"
        title={`Снабжаем стройку Поволжья с ${FOUNDED_YEAR} года`}
        description="«Альтаир Снаб» — оптовый поставщик электроинструмента, крепежа и расходных материалов. Работаем только с бизнесом: магазинами, строительными и монтажными компаниями."
      />

      <section className="container-page grid grid-cols-1 *:min-w-0 gap-10 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="flex flex-col gap-5 text-base leading-relaxed text-foreground/85 sm:text-lg">
          <h2 className="text-[28px] leading-tight font-extrabold text-navy-900 sm:text-4xl">Наша история</h2>
          <p>
            Всё началось с небольшого склада крепежа на окраине Казани. Строительные бригады приезжали за саморезами и
            анкерами и просили привезти «ещё вот это». Так в ассортименте появились диски, свёрла, а потом и
            электроинструмент.
          </p>
          <p>
            Сегодня мы держим на складе всё, что нужно для типовой закупки магазина или подрядчика, и отгружаем заказы в
            день оформления. Главное, чему мы научились за эти годы: партнёру важны не только цена, но и предсказуемость
            — товар есть, документы в порядке, менеджер на связи.
          </p>
          <p>
            В 2026 году мы запустили онлайн-кабинет: партнёры видят свои цены и остатки, а заказы сразу попадают в нашу
            1С. Меньше звонков и переписки — больше времени на продажи.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px self-start overflow-hidden rounded-xl border bg-border">
          {FACTS.map((fact) => (
            <div key={fact.label} className="flex flex-col gap-2 bg-card p-5 sm:p-6">
              <dt className="order-2 text-sm leading-snug text-muted-foreground">{fact.label}</dt>
              <dd className="order-1 font-heading text-[28px] leading-none font-extrabold text-navy-900 sm:text-4xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-y bg-card">
        <div className="container-page py-16 sm:py-24">
          <SectionHeading eyebrow="Вехи" title="Как мы росли" />
          <ol className="mt-12 grid gap-8 md:grid-cols-5 md:gap-6">
            {HISTORY.map((item, index) => (
              <li key={item.year} className="relative flex gap-4 md:flex-col md:gap-3">
                <div className="flex flex-col items-center md:flex-row">
                  <span
                    className={
                      index === HISTORY.length - 1
                        ? "size-3.5 shrink-0 rounded-full bg-brand ring-4 ring-brand-soft"
                        : "size-3.5 shrink-0 rounded-full bg-navy-900 ring-4 ring-navy-50"
                    }
                    aria-hidden="true"
                  />
                  {index < HISTORY.length - 1 ? (
                    <span className="mt-2 w-px flex-1 bg-border md:mt-0 md:ml-2 md:h-px md:w-auto" aria-hidden="true" />
                  ) : null}
                </div>
                <div className="flex flex-col gap-1.5 pb-2">
                  <p className="font-heading text-2xl font-extrabold text-brand-hover">{item.year}</p>
                  <h3 className="text-base font-bold text-navy-900">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Склад и логистика"
          title="Товар есть — и уезжает в тот же день"
          description={`Склад на ${COMPANY_INFO.warehouseAddress.replace("г. Казань, ", "")} работает с понедельника по субботу. Остатки в каталоге и в кабинете обновляются из 1С.`}
        />
        <div className="mt-10 grid grid-cols-1 *:min-w-0 gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <WarehousePlan className="h-auto w-full" />
          <ul className="grid gap-3 sm:grid-cols-2">
            {LOGISTICS.map((item) => (
              <li key={item.title} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
                <span className="flex size-10 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                  <SiteIcon name={item.icon} className="size-5" />
                </span>
                <h3 className="text-base font-bold text-navy-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="container-page py-14 sm:py-20">
          <SectionHeading
            eyebrow="Бренды"
            title="Марки, которые мы возим"
            description="Работаем с производителями напрямую. «Альтаир» — наша собственная марка электроинструмента."
          />
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {BRANDS.map((brand) => (
              <li key={brand.name} className="flex flex-col gap-1 rounded-xl border bg-background px-4 py-5 text-center">
                <span className="font-heading text-lg font-extrabold tracking-tight text-navy-900 uppercase">{brand.name}</span>
                <span className="text-xs text-muted-foreground">{brand.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page grid grid-cols-1 *:min-w-0 gap-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <SectionHeading
          eyebrow="Реквизиты"
          className="lg:sticky lg:top-24 lg:self-start"
          title="Юридическая информация"
          description="Эти данные нужны для договора поставки и платёжных документов. Компания вымышленная — реквизиты придуманы для демонстрации."
        />
        <Requisites />
      </section>

      <CtaBanner className="pb-16 sm:pb-24" />
    </>
  );
}
