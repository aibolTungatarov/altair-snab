import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";

import { AdminTable, type AdminColumn } from "@/components/admin/AdminTable";
import { LeadToggle } from "@/components/admin/LeadToggle";
import { StatusTabs } from "@/components/admin/StatusTabs";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ToneBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { buildHref, readEnumParam } from "@/lib/admin/params";
import { getLeadCounts, listLeads } from "@/lib/admin/queries";
import { formatDateTime, formatPhone } from "@/lib/format";
import type { Lead } from "@/lib/types";

export const metadata: Metadata = { title: "Обращения" };

const PATH = "/admin/leads";
const FILTERS = ["new", "processed", "all"] as const;
type LeadFilter = (typeof FILTERS)[number];

const SOURCE_LABELS: Record<string, string> = {
  contacts: "Контакты",
  partners: "Партнёрам",
  catalog: "Каталог",
  home: "Главная",
};

const EMPTY_TEXT: Record<LeadFilter, { title: string; description: string }> = {
  new: { title: "Новых обращений нет", description: "Все обращения обработаны. Новые появятся здесь, как только посетитель отправит форму." },
  processed: { title: "Обработанных обращений нет", description: "Отметьте обращение как обработанное, и оно переместится сюда." },
  all: { title: "Обращений пока нет", description: "Здесь появятся сообщения из формы на странице «Контакты»." },
};

const columns: AdminColumn<Lead>[] = [
  {
    key: "date",
    header: "Получено",
    cell: (row) => (
      <span className="flex flex-col">
        <span className="tabular text-muted-foreground">{formatDateTime(row.created_at)}</span>
        <span className="text-xs text-muted-foreground">Форма «{SOURCE_LABELS[row.source] ?? row.source}»</span>
      </span>
    ),
  },
  {
    key: "from",
    header: "Отправитель",
    cell: (row) => (
      <span className="flex flex-col">
        <span className="inline-flex items-center gap-2 font-medium">
          {row.name}
          {row.is_processed ? null : (
            <ToneBadge tone="brand" className="px-1.5 py-0 text-[10px]">
              Новое
            </ToneBadge>
          )}
        </span>
        <span className="text-xs text-muted-foreground">{row.company ?? "Частное лицо"}</span>
      </span>
    ),
  },
  {
    key: "contacts",
    header: "Контакты",
    cell: (row) => (
      <span className="flex flex-col gap-0.5">
        {row.phone ? (
          <a href={`tel:${row.phone}`} className="tabular hover:text-link hover:underline">
            {formatPhone(row.phone)}
          </a>
        ) : null}
        {row.email ? (
          <a href={`mailto:${row.email}`} className="text-link hover:underline">
            {row.email}
          </a>
        ) : null}
        {!row.phone && !row.email ? <span className="text-muted-foreground">—</span> : null}
      </span>
    ),
  },
  {
    key: "message",
    header: "Сообщение",
    className: "min-w-72 whitespace-normal",
    cell: (row) => <p className="line-clamp-4 text-foreground" title={row.message ?? undefined}>{row.message ?? "—"}</p>,
  },
  {
    key: "action",
    header: <span className="sr-only">Действие</span>,
    align: "right",
    cell: (row) => <LeadToggle leadId={row.id} processed={row.is_processed} name={row.name} />,
  },
];

export default async function AdminLeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  await requireRole("admin");
  const params = await searchParams;
  const filter: LeadFilter = readEnumParam(params, "filter", FILTERS) ?? "new";

  const [counts, leads] = await Promise.all([getLeadCounts(), listLeads(filter)]);

  const tabs = [
    { value: "new", label: "Новые", count: counts.new },
    { value: "processed", label: "Обработанные", count: counts.processed },
    { value: "all", label: "Все", count: counts.all },
  ].map((tab) => ({ ...tab, href: buildHref(PATH, {}, { filter: tab.value === "new" ? undefined : tab.value }) }));

  return (
    <>
      <PageHeader
        title="Обращения"
        description="Сообщения из форм сайта. Ответьте по телефону или e-mail и отметьте обращение обработанным."
      />
      <div className="mb-4">
        <StatusTabs tabs={tabs} active={filter} label="Фильтр обращений" />
      </div>
      <AdminTable
        caption="Обращения с сайта"
        columns={columns}
        rows={leads}
        rowKey={(row) => row.id}
        rowClassName={(row) => (row.is_processed ? undefined : "bg-brand-soft/40")}
        minWidth={960}
        empty={<EmptyState size="compact" icon={MessageSquare} {...EMPTY_TEXT[filter]} />}
      />
    </>
  );
}
