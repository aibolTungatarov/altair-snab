import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone, Warehouse } from "lucide-react";

import { LeadForm } from "@/components/site/LeadForm";
import { MapSketch } from "@/components/site/MapSketch";
import { PageIntro } from "@/components/site/PageIntro";
import { Requisites } from "@/components/site/Requisites";
import { SectionHeading } from "@/components/site/SectionHeading";
import { COMPANY_INFO, DEMO_EMAIL_DOMAIN } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Контакты",
  description: `Телефон отдела продаж ${COMPANY_INFO.phone}, e-mail ${COMPANY_INFO.email}, офис и склад в Казани. Напишите нам — ответим в течение рабочего дня.`,
};

const DEPARTMENTS = [
  { title: "Отдел продаж", text: "Цены, наличие, счета и подключение к кабинету", email: COMPANY_INFO.email },
  { title: "Склад", text: "Самовывоз, документы на отгрузку, возвраты", email: `sklad@${DEMO_EMAIL_DOMAIN}` },
  { title: "Бухгалтерия", text: "Сверка взаиморасчётов, закрывающие документы", email: `buh@${DEMO_EMAIL_DOMAIN}` },
];

export default function ContactsPage() {
  return (
    <>
      <PageIntro
        crumb="Контакты"
        eyebrow="Контакты"
        title="Свяжитесь с нами"
        description="Позвоните в отдел продаж или оставьте сообщение — ответим в течение рабочего дня. Партнёрам удобнее писать менеджеру из кабинета."
      />

      <section className="container-page grid grid-cols-1 *:min-w-0 gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
        <div className="flex flex-col gap-6">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <li className="flex items-start gap-4 rounded-xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-hover">
                <Phone className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">Отдел продаж</p>
                <a href={COMPANY_INFO.phoneHref} className="font-heading text-xl font-extrabold text-navy-900 hover:text-brand-hover">
                  {COMPANY_INFO.phone}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-4 rounded-xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                <Mail className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">E-mail</p>
                <a href={`mailto:${COMPANY_INFO.email}`} className="truncate text-lg font-semibold text-navy-900 hover:text-brand-hover">
                  {COMPANY_INFO.email}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-4 rounded-xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">Офис</p>
                <p className="font-medium text-foreground">{COMPANY_INFO.legalAddress}</p>
              </div>
            </li>
            <li className="flex items-start gap-4 rounded-xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                <Warehouse className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">Склад и самовывоз</p>
                <p className="font-medium text-foreground">{COMPANY_INFO.warehouseAddress}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {COMPANY_INFO.workHours}, суббота — до 14:00
                </p>
              </div>
            </li>
          </ul>

          <div className="overflow-hidden rounded-xl border">
            <MapSketch className="block h-56 w-full sm:h-64" />
          </div>
        </div>

        <div className="flex flex-col gap-6 rounded-2xl border bg-card p-5 sm:p-8">
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900 sm:text-[28px]">Напишите нам</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Спросите о наличии, ценах или условиях партнёрства. Сообщение попадёт менеджеру отдела продаж.
            </p>
          </div>
          <LeadForm />
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="container-page py-14 sm:py-20">
          <SectionHeading eyebrow="Отделы" title="Кому написать напрямую" />
          <ul className="mt-8 grid gap-3 md:grid-cols-3">
            {DEPARTMENTS.map((dept) => (
              <li key={dept.title} className="flex flex-col gap-2 rounded-xl border bg-background p-5">
                <h3 className="text-base font-bold text-navy-900">{dept.title}</h3>
                <p className="text-sm text-muted-foreground">{dept.text}</p>
                <a href={`mailto:${dept.email}`} className="mt-auto pt-2 text-sm font-semibold text-link hover:underline">
                  {dept.email}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page grid grid-cols-1 *:min-w-0 gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <SectionHeading
          eyebrow="Реквизиты"
          className="lg:sticky lg:top-24 lg:self-start"
          title="Реквизиты для договора"
          description="Компания вымышленная: реквизиты придуманы для демонстрации и не принадлежат реальной организации."
        />
        <Requisites />
      </section>
    </>
  );
}
