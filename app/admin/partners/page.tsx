import type { Metadata } from "next";
import Link from "next/link";
import { Building2, SearchX } from "lucide-react";

import { AdminTable, type AdminColumn } from "@/components/admin/AdminTable";
import { InfoList, Mono, SheetSection } from "@/components/admin/Blocks";
import { SearchBox } from "@/components/admin/Filters";
import { PartnerActions } from "@/components/admin/PartnerActions";
import { StatusTabs } from "@/components/admin/StatusTabs";
import { UrlSheet } from "@/components/admin/UrlSheet";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge, ToneBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireRole } from "@/lib/auth";
import { buildHref, isUuid, readEnumParam, readParam, sanitizeSearch } from "@/lib/admin/params";
import {
  getCompanyDetails,
  getCompanyStatusCounts,
  listCompanies,
  type CompanyDetails,
  type CompanyListRow,
} from "@/lib/admin/queries";
import { COMPANY_STATUSES, COMPANY_STATUS_META, EXCHANGE_OPERATION_LABELS, type ExchangeOperation } from "@/lib/constants";
import { formatDate, formatDateTime, formatPercent, formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Партнёры" };

const PATH = "/admin/partners";

const TAB_LABELS: Record<string, string> = {
  pending: "На рассмотрении",
  approved: "Одобренные",
  rejected: "Отклонённые",
  blocked: "Заблокированные",
};

export default async function AdminPartnersPage({ searchParams }: PageProps<"/admin/partners">) {
  await requireRole("admin");
  const params = await searchParams;
  const status = readEnumParam(params, "status", COMPANY_STATUSES);
  const q = sanitizeSearch(readParam(params, "q"));
  const companyParam = readParam(params, "company");
  const selectedId = isUuid(companyParam) ? companyParam : undefined;

  const [counts, rows, details] = await Promise.all([
    getCompanyStatusCounts(),
    listCompanies({ status, q }),
    selectedId ? getCompanyDetails(selectedId) : Promise.resolve(null),
  ]);

  const tabs = [
    { value: undefined, label: "Все", count: counts.all },
    ...COMPANY_STATUSES.map((s) => ({ value: s as string, label: TAB_LABELS[s], count: counts[s] })),
  ].map((tab) => ({ ...tab, href: buildHref(PATH, params, { status: tab.value, company: undefined }) }));

  const rowHref = (row: CompanyListRow) => buildHref(PATH, params, { company: row.id });
  const closeHref = buildHref(PATH, params, { company: undefined });

  const columns: AdminColumn<CompanyListRow>[] = [
    {
      key: "name",
      header: "Компания",
      cell: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-foreground">{row.name}</span>
          <span className="tabular text-xs text-muted-foreground">
            ИНН {row.inn}
            {row.city ? ` · ${row.city}` : ""}
          </span>
        </span>
      ),
    },
    {
      key: "type",
      header: "Тип деятельности",
      cell: (row) => <span className="text-muted-foreground">{row.business_type ?? "—"}</span>,
    },
    {
      key: "contact",
      header: "Контактное лицо",
      cell: (row) => (
        <span className="flex flex-col">
          <span>{row.contact?.full_name ?? "—"}</span>
          <span className="text-xs text-muted-foreground">{row.email ?? ""}</span>
        </span>
      ),
    },
    {
      key: "discount",
      header: "Скидка",
      align: "right",
      cell: (row) => (row.status === "approved" || row.status === "blocked" ? formatPercent(row.discount_percent) : "—"),
      className: "tabular",
    },
    { key: "status", header: "Статус", cell: (row) => <StatusBadge kind="company" status={row.status} size="sm" /> },
    {
      key: "onec",
      header: "Код 1С",
      cell: (row) =>
        row.onec_code ? <Mono>{row.onec_code}</Mono> : <span className="text-muted-foreground">—</span>,
    },
    {
      key: "created",
      header: "Заявка",
      align: "right",
      cell: (row) => <span className="tabular text-muted-foreground">{formatDate(row.created_at)}</span>,
    },
  ];

  const filtered = Boolean(status || q);

  return (
    <>
      <PageHeader
        title="Партнёры"
        description="Заявки на партнёрство: проверьте реквизиты, назначьте скидку — при одобрении контрагент уходит в 1С."
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs tabs={tabs} active={status} label="Статус заявки" />
        <SearchBox placeholder="Название или ИНН" label="Поиск по названию или ИНН" />
      </div>

      <AdminTable
        caption="Партнёры и заявки"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={rowHref}
        preserveScroll
        rowLabel={(row) => `Открыть карточку: ${row.name}`}
        selectedKey={selectedId}
        rowClassName={(row) => (row.status === "pending" ? "bg-warning-soft/40" : undefined)}
        empty={
          filtered ? (
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Ничего не найдено"
              description="Измените запрос или выберите другую вкладку."
              action={
                <Link href={PATH} className="text-sm font-medium text-link hover:underline">
                  Сбросить фильтры
                </Link>
              }
            />
          ) : (
            <EmptyState
              size="compact"
              icon={Building2}
              title="Заявок пока нет"
              description="Когда компания заполнит форму на странице «Стать партнёром», заявка появится здесь."
            />
          )
        }
      />

      <UrlSheet
        open={Boolean(details)}
        closeHref={closeHref}
        title={details?.company.name ?? "Карточка партнёра"}
        description={details ? `ИНН ${details.company.inn} · заявка от ${formatDate(details.company.created_at)}` : undefined}
        headerExtra={
          details ? (
            <>
              <StatusBadge kind="company" status={details.company.status} />
              {details.company.status === "approved" || details.company.status === "blocked" ? (
                <ToneBadge tone="brand">Скидка {formatPercent(details.company.discount_percent)}</ToneBadge>
              ) : null}
            </>
          ) : null
        }
      >
        {details ? <PartnerCard details={details} /> : null}
      </UrlSheet>

      {companyParam && !details ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Карточка не найдена: возможно, заявка была удалена.{" "}
          <Link href={closeHref} className="text-link hover:underline">
            Закрыть
          </Link>
        </p>
      ) : null}
    </>
  );
}

function PartnerCard({ details }: { details: CompanyDetails }) {
  const { company, contact, reviewer, logs, ordersCount } = details;
  const statusMeta = COMPANY_STATUS_META[company.status];

  return (
    <div className="flex flex-col">
      <SheetSection title="Действия">
        <PartnerActions
          key={`${company.id}-${company.status}-${company.discount_percent}`}
          companyId={company.id}
          companyName={company.name}
          status={company.status}
          discountPercent={company.discount_percent}
          hasOnecRef={Boolean(company.onec_ref)}
        />
        {company.status === "rejected" && company.reject_reason ? (
          <Alert variant="destructive" className="mt-3">
            <AlertTitle>Причина отказа</AlertTitle>
            <AlertDescription>{company.reject_reason}</AlertDescription>
          </Alert>
        ) : null}
      </SheetSection>

      <SheetSection title="Реквизиты">
        <InfoList
          items={[
            { label: "Полное название", value: company.name, wide: true },
            { label: "ИНН", value: <span className="tabular">{company.inn}</span> },
            { label: "КПП", value: company.kpp ? <span className="tabular">{company.kpp}</span> : "—" },
            { label: "Юридический адрес", value: company.legal_address ?? "—", wide: true },
            { label: "Город", value: company.city ?? "—" },
            { label: "Тип деятельности", value: company.business_type ?? "—" },
            { label: "Телефон", value: company.phone ? formatPhone(company.phone) : "—" },
            {
              label: "E-mail",
              value: company.email ? (
                <a href={`mailto:${company.email}`} className="text-link hover:underline">
                  {company.email}
                </a>
              ) : (
                "—"
              ),
            },
            { label: "Сайт", value: company.website ?? "—" },
            { label: "Заказов", value: String(ordersCount) },
          ]}
        />
      </SheetSection>

      <SheetSection title="Контактное лицо">
        {contact ? (
          <InfoList
            items={[
              { label: "ФИО", value: contact.full_name },
              { label: "Должность", value: contact.job_title ?? "—" },
              { label: "Телефон", value: contact.phone ? formatPhone(contact.phone) : "—" },
              { label: "E-mail для входа", value: contact.email ?? "—" },
            ]}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Контактное лицо не указано.</p>
        )}
      </SheetSection>

      <SheetSection title="Комментарий из заявки">
        <p className="text-sm whitespace-pre-line text-foreground">
          {company.comment ?? <span className="text-muted-foreground">Комментария нет.</span>}
        </p>
      </SheetSection>

      <SheetSection title="Рассмотрение">
        <InfoList
          items={[
            { label: "Статус", value: statusMeta.label },
            { label: "Дата решения", value: company.reviewed_at ? formatDateTime(company.reviewed_at) : "—" },
            { label: "Кто рассмотрел", value: reviewer ?? "—" },
            {
              label: "Скидка",
              value: company.status === "approved" || company.status === "blocked" ? formatPercent(company.discount_percent) : "—",
            },
          ]}
        />
      </SheetSection>

      <SheetSection title="Данные 1С">
        {company.onec_ref ? (
          <InfoList
            items={[
              { label: "Код контрагента", value: <Mono>{company.onec_code ?? "—"}</Mono> },
              { label: "Ref_Key", value: <Mono>{company.onec_ref}</Mono>, wide: true },
            ]}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {company.status === "approved"
              ? "Контрагент ещё не создан в 1С. Нажмите «Передать в 1С» или повторите операцию из журнала обмена."
              : "Контрагент создаётся в 1С при одобрении заявки."}
          </p>
        )}
        {logs.length > 0 ? (
          <ul className="mt-4 divide-y rounded-md border">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <Link href={`/admin/exchange?log=${log.id}`} className="min-w-0 flex-1 truncate text-link hover:underline">
                  {EXCHANGE_OPERATION_LABELS[log.operation as ExchangeOperation] ?? log.operation}
                  {log.attempt > 1 ? `, попытка ${log.attempt}` : ""}
                </Link>
                <StatusBadge kind="log" status={log.status} size="sm" />
                <span className="tabular w-32 shrink-0 text-right text-xs text-muted-foreground">
                  {formatDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </SheetSection>
    </div>
  );
}
