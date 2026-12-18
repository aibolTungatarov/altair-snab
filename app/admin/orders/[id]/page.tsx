import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ExternalLink, History } from "lucide-react";

import { InfoList, Mono, Section } from "@/components/admin/Blocks";
import { ResendOrderButton, RetryExchangeButton } from "@/components/admin/ExchangeButtons";
import { ExchangeLogView, HttpStatus, operationLabel } from "@/components/admin/ExchangeLogView";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { isUuid } from "@/lib/admin/params";
import { getOrderDetails, RETRYABLE_OPERATIONS } from "@/lib/admin/queries";
import { EXCHANGE_DIRECTION_LABELS, EXCHANGE_SOURCE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime, formatDuration, formatNumber, formatPercent, formatPhone, formatQty } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Заказ не найден" };
  await requireRole("admin");
  const details = await getOrderDetails(id).catch(() => null);
  return { title: details ? `Заказ ${details.order.number}` : "Заказ не найден" };
}

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const details = await getOrderDetails(id);
  if (!details) notFound();

  const { order, company, author, items, history, logs } = details;
  const discountSum = Math.max(0, Number(order.subtotal) - Number(order.total));

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Заказы", href: "/admin/orders" }, { label: order.number }]}
        title={`Заказ ${order.number}`}
        badges={
          <>
            <StatusBadge kind="order" status={order.status} />
            <StatusBadge kind="exchange" status={order.exchange_status} />
          </>
        }
        description={`Создан ${formatDateTime(order.created_at)} · обновлён ${formatDateTime(order.updated_at)}`}
        actions={
          <>
            <AutoRefresh />
            {order.exchange_status !== "synced" ? (
              <ResendOrderButton orderId={order.id} orderNumber={order.number} />
            ) : null}
          </>
        }
      />

      {order.exchange_status === "error" ? (
        <Alert variant="destructive" className="mb-6">
          <AlertTitle>Заказ не передан в 1С</AlertTitle>
          <AlertDescription>
            {order.exchange_error ?? "Учётная система не ответила."} Заказ сохранён на сайте — отправьте его повторно,
            когда 1С станет доступна.
          </AlertDescription>
        </Alert>
      ) : order.exchange_status === "pending" ? (
        <Alert className="mb-6">
          <AlertTitle>Заказ ожидает передачи в 1С</AlertTitle>
          <AlertDescription>
            Документ в учётной системе ещё не создан. Если статус не меняется, отправьте заказ повторно.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title={`Позиции · ${formatNumber(items.length)}`} className="[&>div]:p-0">
            {items.length === 0 ? (
              <EmptyState size="compact" title="В заказе нет позиций" />
            ) : (
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="w-10 px-3 text-[11px] text-muted-foreground uppercase">№</TableHead>
                    <TableHead className="px-3 text-[11px] text-muted-foreground uppercase">Товар</TableHead>
                    <TableHead className="px-3 text-right text-[11px] text-muted-foreground uppercase">Кол-во</TableHead>
                    <TableHead className="px-3 text-right text-[11px] text-muted-foreground uppercase">РРЦ</TableHead>
                    <TableHead className="px-3 text-right text-[11px] text-muted-foreground uppercase">Цена</TableHead>
                    <TableHead className="px-3 text-right text-[11px] text-muted-foreground uppercase">Сумма</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="tabular px-3 py-2 text-[13px] text-muted-foreground">{item.line_no}</TableCell>
                      <TableCell className="px-3 py-2 text-[13px] whitespace-normal">
                        <span className="block font-medium">{item.name}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">{item.sku}</span>
                      </TableCell>
                      <TableCell className="tabular px-3 py-2 text-right text-[13px]">{formatQty(item.qty, item.unit)}</TableCell>
                      <TableCell className="px-3 py-2 text-right text-[13px]">
                        <Money value={item.base_price} muted />
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right text-[13px]">
                        <Money value={item.price} />
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right text-[13px] font-medium">
                        <Money value={item.sum} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter className="bg-muted/30">
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="px-3 py-1.5 text-right text-[13px] text-muted-foreground">
                      Сумма по РРЦ
                    </TableCell>
                    <TableCell className="px-3 py-1.5 text-right text-[13px]">
                      <Money value={order.subtotal} />
                    </TableCell>
                  </TableRow>
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="px-3 py-1.5 text-right text-[13px] text-muted-foreground">
                      Скидка партнёра {formatPercent(order.discount_percent)}
                    </TableCell>
                    <TableCell className="px-3 py-1.5 text-right text-[13px] text-success">
                      −<Money value={discountSum} />
                    </TableCell>
                  </TableRow>
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="px-3 py-2 text-right text-sm font-semibold">
                      К оплате
                    </TableCell>
                    <TableCell className="px-3 py-2 text-right text-sm font-bold">
                      <Money value={order.total} />
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </Section>

          <Section
            title={`Журнал обмена по заказу · ${formatNumber(logs.length)}`}
            actions={
              <Link
                href={`/admin/exchange`}
                className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline"
              >
                Весь журнал
                <ExternalLink className="size-3" aria-hidden="true" />
              </Link>
            }
            className="[&>div]:p-0"
          >
            {logs.length === 0 ? (
              <EmptyState
                size="compact"
                title="Записей обмена нет"
                description="Запросы к 1С и ответы по этому заказу появятся здесь."
              />
            ) : (
              <ul className="divide-y">
                {logs.map((log) => (
                  <li key={log.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
                        <ChevronDown
                          className="size-4 shrink-0 -rotate-90 text-muted-foreground transition-transform group-open:rotate-0"
                          aria-hidden="true"
                        />
                        <span className="tabular w-36 shrink-0 text-muted-foreground">{formatDateTime(log.created_at, { withSeconds: true })}</span>
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-medium">{operationLabel(log.operation)}</span>
                          <span className="text-muted-foreground">
                            {" "}
                            · {EXCHANGE_DIRECTION_LABELS[log.direction]}
                            {log.attempt > 1 ? ` · попытка ${log.attempt}` : ""}
                          </span>
                        </span>
                        <HttpStatus status={log.response_status} />
                        <span className="tabular hidden w-16 text-right text-muted-foreground sm:inline">
                          {formatDuration(log.duration_ms)}
                        </span>
                        <StatusBadge kind="log" status={log.status} size="sm" />
                      </summary>
                      <div className="border-t bg-muted/20 px-4 py-4">
                        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
                          {log.status === "error" && log.direction === "outbound" && RETRYABLE_OPERATIONS.includes(log.operation) ? (
                            <RetryExchangeButton logId={log.id} size="xs" />
                          ) : null}
                          <Link href={`/admin/exchange?log=${log.id}`} className="text-xs font-medium text-link hover:underline">
                            Открыть в журнале
                          </Link>
                        </div>
                        <ExchangeLogView log={log} compact />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section
            title="Партнёр"
            actions={
              company ? (
                <Link href={`/admin/partners?company=${company.id}`} className="text-xs font-medium text-link hover:underline">
                  Карточка
                </Link>
              ) : null
            }
          >
            {company ? (
              <InfoList
                className="sm:grid-cols-1"
                items={[
                  { label: "Компания", value: <span className="font-medium">{company.name}</span> },
                  { label: "ИНН / КПП", value: <span className="tabular">{[company.inn, company.kpp].filter(Boolean).join(" / ")}</span> },
                  {
                    label: "Оформил",
                    value: author
                      ? [author.full_name, author.job_title].filter(Boolean).join(", ")
                      : "—",
                  },
                  { label: "Телефон", value: formatPhone(author?.phone ?? company.phone) },
                  { label: "Код контрагента в 1С", value: company.onec_code ? <Mono>{company.onec_code}</Mono> : "—" },
                ]}
              />
            ) : (
              <p className="text-sm text-muted-foreground">Компания не найдена.</p>
            )}
          </Section>

          <Section title="Доставка и 1С">
            <InfoList
              className="sm:grid-cols-1"
              items={[
                { label: "Адрес доставки", value: order.delivery_address ?? "—" },
                { label: "Желаемая дата", value: order.desired_date ? formatDate(order.desired_date) : "—" },
                { label: "Комментарий", value: order.comment ? <span className="whitespace-pre-line">{order.comment}</span> : "—" },
                { label: "Номер документа 1С", value: order.onec_number ? <Mono>{order.onec_number}</Mono> : "—" },
                { label: "Ref_Key документа", value: order.onec_ref ? <Mono>{order.onec_ref}</Mono> : "—" },
                { label: "Менеджер", value: order.manager_name ?? "—" },
              ]}
            />
          </Section>

          <Section title="История статусов">
            {history.length === 0 ? (
              <EmptyState size="compact" icon={History} title="История пуста" />
            ) : (
              <ol className="relative flex flex-col gap-4 border-l pl-5">
                {history.map((entry) => (
                  <li key={entry.id} className="relative">
                    <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge kind="order" status={entry.status} size="sm" />
                      <span className="tabular text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {EXCHANGE_SOURCE_LABELS[entry.source]}
                      {entry.actor ? ` · ${entry.actor}` : ""}
                    </p>
                    {entry.comment ? <p className="mt-0.5 text-[13px] text-foreground">{entry.comment}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
