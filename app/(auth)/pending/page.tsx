import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Ban, CircleX, Clock, type LucideIcon } from "lucide-react";

import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { homePathFor, requireUser } from "@/lib/auth";
import { COMPANY_INFO } from "@/lib/constants";
import { formatDateLong, formatPhone } from "@/lib/format";
import type { CompanyStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Статус заявки" };

const VIEW: Record<Exclude<CompanyStatus, "approved">, { icon: LucideIcon; tone: string; title: string; text: string }> = {
  pending: {
    icon: Clock,
    tone: "bg-warning-soft text-warning",
    title: "Заявка на рассмотрении",
    text: "Мы проверяем данные компании. Обычно это занимает один рабочий день. Как только заявку одобрят, эта страница сама откроет кабинет.",
  },
  rejected: {
    icon: CircleX,
    tone: "bg-danger-soft text-danger",
    title: "Заявка отклонена",
    text: "К сожалению, мы не смогли одобрить заявку. Причина указана ниже — свяжитесь с нами, и мы поможем её устранить.",
  },
  blocked: {
    icon: Ban,
    tone: "bg-neutral-soft text-neutral",
    title: "Доступ приостановлен",
    text: "Доступ компании к кабинету временно закрыт. Свяжитесь с вашим менеджером, чтобы уточнить детали.",
  },
};

const STEPS = ["Заявка получена", "Проверка реквизитов", "Доступ к ценам и заказам"];

export default async function PendingPage() {
  const user = await requireUser();
  const home = homePathFor(user);
  if (home !== "/pending") redirect(home);

  const company = user.company;
  const status = (company?.status ?? "pending") as Exclude<CompanyStatus, "approved">;
  const view = VIEW[status] ?? VIEW.pending;
  const Icon = view.icon;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-4">
        <span className={`flex size-14 items-center justify-center rounded-full ${view.tone}`}>
          <Icon className="size-7" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">{view.title}</h1>
          <p className="mt-2 text-muted-foreground">{view.text}</p>
        </div>
      </div>

      {status === "rejected" && company?.reject_reason ? (
        <div className="rounded-xl border border-danger/25 bg-danger-soft p-4 sm:p-5" data-testid="reject-reason">
          <p className="text-sm font-semibold text-danger">Причина отказа</p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{company.reject_reason}</p>
        </div>
      ) : null}

      {status === "pending" ? (
        <ol className="grid gap-2 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className={`rounded-lg border p-3 text-sm ${index === 0 ? "border-success/30 bg-success-soft text-success" : index === 1 ? "border-warning/30 bg-warning-soft text-warning" : "bg-card text-muted-foreground"}`}
            >
              <span className="block text-xs font-semibold opacity-70">Шаг {index + 1}</span>
              <span className="font-medium">{step}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {company ? (
        <div className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Компания</p>
              <p className="mt-1 font-heading text-lg font-bold text-foreground">{company.name}</p>
            </div>
            <StatusBadge kind="company" status={company.status} />
          </div>
          <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">ИНН</dt>
              <dd className="font-medium tabular">{company.inn}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Заявка подана</dt>
              <dd className="font-medium">{formatDateLong(company.created_at)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Контактное лицо</dt>
              <dd className="font-medium">{user.profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">E-mail</dt>
              <dd className="font-medium break-all">{user.email}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
          К вашей учётной записи пока не привязана компания. Свяжитесь с нами — мы поможем завершить регистрацию.
        </div>
      )}

      <div className="rounded-xl border bg-navy-50 p-4 text-sm sm:p-5">
        <p className="font-semibold text-navy-900">Есть вопросы по заявке?</p>
        <p className="mt-1 text-muted-foreground">
          Позвоните{" "}
          <a href={COMPANY_INFO.phoneHref} className="font-medium whitespace-nowrap text-link hover:underline">
            {formatPhone(COMPANY_INFO.phone)}
          </a>{" "}
          или напишите на{" "}
          <a href={`mailto:${COMPANY_INFO.email}`} className="font-medium text-link hover:underline">
            {COMPANY_INFO.email}
          </a>
          . {COMPANY_INFO.workHours}.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/catalog">Смотреть каталог</Link>
          </Button>
          <SignOutButton />
        </div>
        {status === "pending" ? <AutoRefresh intervalMs={15000} label="Статус обновляется автоматически" /> : null}
      </div>
    </div>
  );
}
