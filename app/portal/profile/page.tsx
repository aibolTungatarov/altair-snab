import type { Metadata } from "next";

import { PhoneForm } from "@/components/portal/PhoneForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge, ToneBadge } from "@/components/shared/StatusBadge";
import { requireApprovedPartner } from "@/lib/auth";
import { COMPANY_INFO } from "@/lib/constants";
import { formatDate, formatPercent, formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Профиль" };

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-words text-foreground">{children || "—"}</dd>
    </div>
  );
}

export default async function PortalProfilePage() {
  const user = await requireApprovedPartner();
  const { company, profile } = user;

  return (
    <>
      <PageHeader
        title="Профиль"
        description="Реквизиты компании и контактное лицо. Чтобы изменить реквизиты, обратитесь в отдел продаж."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="company-title">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <h2 id="company-title" className="mr-auto text-lg font-semibold">
              {company.name}
            </h2>
            <StatusBadge kind="company" status={company.status} />
            <ToneBadge tone="brand">Скидка {formatPercent(company.discount_percent)}</ToneBadge>
          </div>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Field label="ИНН">
              <span className="font-mono">{company.inn}</span>
            </Field>
            <Field label="КПП">{company.kpp ? <span className="font-mono">{company.kpp}</span> : null}</Field>
            <Field label="Юридический адрес" wide>
              {company.legal_address}
            </Field>
            <Field label="Город">{company.city}</Field>
            <Field label="Вид деятельности">{company.business_type}</Field>
            <Field label="Телефон компании">{company.phone ? formatPhone(company.phone) : null}</Field>
            <Field label="E-mail компании">{company.email}</Field>
            <Field label="Сайт">{company.website}</Field>
            <Field label="Код в 1С">{company.onec_code ? <span className="font-mono">{company.onec_code}</span> : null}</Field>
            <Field label="Партнёр с">{formatDate(company.reviewed_at ?? company.created_at)}</Field>
          </dl>
        </section>

        <div className="flex flex-col gap-6">
          <section className="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="contact-title">
            <h2 id="contact-title" className="mb-5 text-lg font-semibold">
              Контактное лицо
            </h2>
            <dl className="flex flex-col gap-4">
              <Field label="ФИО">{profile.full_name}</Field>
              <Field label="Должность">{profile.job_title}</Field>
              <Field label="E-mail для входа">{user.email}</Field>
            </dl>
            <div className="mt-5 border-t pt-5">
              <PhoneForm phone={profile.phone} />
            </div>
          </section>

          <section className="rounded-xl border bg-navy-50 p-5 sm:p-6" aria-labelledby="support-title">
            <h2 id="support-title" className="text-base font-semibold">
              Нужно изменить реквизиты?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Позвоните в отдел продаж — {COMPANY_INFO.workHours.toLowerCase()}.
            </p>
            <a href={COMPANY_INFO.phoneHref} className="mt-3 inline-block font-semibold text-link hover:underline">
              {COMPANY_INFO.phone}
            </a>
            <p className="text-sm">
              <a href={`mailto:${COMPANY_INFO.email}`} className="text-link hover:underline">
                {COMPANY_INFO.email}
              </a>
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
