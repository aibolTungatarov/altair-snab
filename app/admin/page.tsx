import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  CalendarDays,
  ClipboardList,
  MessageSquare,
  ShoppingCart,
  Wallet,
} from "lucide-react";

import { Section, StatCard } from "@/components/admin/Blocks";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { getDashboardData, type DashboardEvent } from "@/lib/admin/queries";
import { formatDateTime, formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Дашборд" };

const EVENT_ICONS = { company: Building2, order: ShoppingCart, log: ArrowLeftRight } as const;

function EventBadge({ badge }: { badge: DashboardEvent["badge"] }) {
  switch (badge.kind) {
    case "company":
      return <StatusBadge kind="company" status={badge.status} size="sm" />;
    case "order":
      return <StatusBadge kind="order" status={badge.status} size="sm" />;
    default:
      return <StatusBadge kind="log" status={badge.status} size="sm" />;
  }
}

export default async function AdminDashboardPage() {
  const user = await requireRole("admin");
  const data = await getDashboardData();
  const { counters } = data;

  return (
    <>
      <PageHeader
        title="Дашборд"
        description={`Здравствуйте, ${user.profile.full_name.split(" ")[0]}! Заявки партнёров, заказы и состояние обмена с 1С.`}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Заявки на рассмотрении"
          value={formatNumber(counters.pendingCompanies)}
          hint={counters.pendingCompanies > 0 ? "Ждут решения" : "Новых заявок нет"}
          icon={Building2}
          href="/admin/partners?status=pending"
          tone={counters.pendingCompanies > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Заказов сегодня"
          value={formatNumber(data.ordersToday)}
          hint="С начала суток"
          icon={ClipboardList}
          href="/admin/orders"
        />
        <StatCard
          label="Заказов за неделю"
          value={formatNumber(data.ordersWeek)}
          hint="За последние 7 дней"
          icon={CalendarDays}
          href="/admin/orders"
        />
        <StatCard
          label="Сумма за неделю"
          value={<Money value={data.sumWeek} />}
          hint="Без отменённых заказов"
          icon={Wallet}
        />
        <StatCard
          label="Ошибки обмена"
          value={formatNumber(counters.exchangeErrors)}
          hint={
            data.ordersExchangeErrors > 0
              ? `Заказов без передачи в 1С: ${formatNumber(data.ordersExchangeErrors)}`
              : counters.exchangeErrors > 0
                ? "Требуют повтора"
                : "Обмен работает без ошибок"
          }
          icon={AlertTriangle}
          href="/admin/exchange?status=error"
          tone={counters.exchangeErrors > 0 ? "danger" : "default"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Section
          title="Последние события"
          actions={
            <Link href="/admin/exchange" className="text-xs font-medium text-link hover:underline">
              Журнал обмена
            </Link>
          }
          className="[&>div]:p-0"
        >
          {data.events.length === 0 ? (
            <EmptyState
              size="compact"
              title="Событий пока нет"
              description="Здесь появятся новые заявки, заказы и записи журнала обмена."
            />
          ) : (
            <ul className="divide-y">
              {data.events.map((event) => {
                const Icon = EVENT_ICONS[event.kind];
                return (
                  <li key={event.id} className="relative flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={event.href}
                        className="block truncate text-sm font-medium text-foreground outline-none after:absolute after:inset-0 hover:underline focus-visible:underline"
                      >
                        {event.title}
                      </Link>
                      {event.subtitle ? (
                        <p className="truncate text-xs text-muted-foreground">{event.subtitle}</p>
                      ) : null}
                    </div>
                    <EventBadge badge={event.badge} />
                    <time
                      dateTime={event.at}
                      className="tabular hidden w-32 shrink-0 text-right text-xs text-muted-foreground sm:block"
                    >
                      {formatDateTime(event.at)}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <div className="flex flex-col gap-4">
          <Section title="Быстрые переходы">
            <ul className="flex flex-col gap-1 text-sm">
              <QuickLink href="/admin/partners?status=pending" icon={Building2} label="Заявки партнёров" count={counters.pendingCompanies} />
              <QuickLink href="/admin/orders?exchange=error" icon={ClipboardList} label="Заказы с ошибкой обмена" count={data.ordersExchangeErrors} />
              <QuickLink href="/admin/exchange?status=error" icon={ArrowLeftRight} label="Ошибки в журнале обмена" count={counters.exchangeErrors} />
              <QuickLink href="/admin/leads" icon={MessageSquare} label="Новые обращения" count={counters.newLeads} />
            </ul>
          </Section>
          <p className="px-1 text-xs leading-relaxed text-muted-foreground">
            Данные обновляются при каждом открытии страницы. Счётчики в меню показывают, что требует вашего
            внимания.
          </p>
        </div>
      </div>
    </>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  count,
}: {
  href: string;
  icon: typeof Building2;
  label: string;
  count: number;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-9 items-center gap-2.5 rounded-md px-2 text-foreground transition-colors hover:bg-accent"
      >
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
        <span className="flex-1 truncate">{label}</span>
        <span
          className={
            count > 0
              ? "tabular rounded-full bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand-hover"
              : "tabular text-xs text-muted-foreground"
          }
        >
          {formatNumber(count)}
        </span>
      </Link>
    </li>
  );
}
