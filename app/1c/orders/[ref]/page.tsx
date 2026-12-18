import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrderCommands } from "@/components/onec/OrderCommands";
import { CommandBar, commandButtonClass, CommandSeparator, Field, onecTableClass as t, OnecTitle, StatusLine } from "@/components/onec/ui";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { Money } from "@/components/shared/Money";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { formatDateTime, formatNumber, formatPhone } from "@/lib/format";
import { UUID_PATTERN } from "@/lib/onec/odata";
import { getOnecOrder } from "@/lib/onec/queries";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/1c/orders/[ref]">): Promise<Metadata> {
  await requireRole("admin", "manager");
  const { ref } = await params;
  const order = UUID_PATTERN.test(ref) ? await getOnecOrder(ref) : null;
  return { title: order ? `Заказ клиента ${order.number}` : "Заказ клиента" };
}

export default async function Page({ params }: PageProps<"/1c/orders/[ref]">) {
  await requireRole("admin", "manager");
  const { ref } = await params;
  if (!UUID_PATTERN.test(ref)) notFound();
  const order = await getOnecOrder(ref);
  if (!order) notFound();

  const counterparty = order.counterparty;
  const qtyTotal = order.items.reduce((acc, item) => acc + item.Количество, 0);

  return (
    <section>
      <OnecTitle aside={<AutoRefresh label="Документ обновляется автоматически" className="text-[12px] text-onec-muted" />}>
        <span className={cn(order.status === "new" && "font-bold")}>
          Заказ клиента {order.number} от {formatDateTime(order.date, { withSeconds: true })}
        </span>
      </OnecTitle>

      <CommandBar>
        <Link href="/1c" className={commandButtonClass()}>
          <ArrowLeft aria-hidden="true" />
          К списку
        </Link>
        <CommandSeparator />
        <OrderCommands orderRef={order.ref_key} number={order.number} status={order.status} />
      </CommandBar>

      <div className="mb-3 grid grid-cols-2 gap-x-6 gap-y-1.5 border border-onec-panel-border bg-onec-panel p-2.5">
        <Field label="Номер">{order.number}</Field>
        <Field label="Дата">{formatDateTime(order.date, { withSeconds: true })}</Field>
        <Field label="Статус">
          <StatusBadge kind="onec" status={order.status} size="sm" />
        </Field>
        <Field label="Менеджер">{order.manager ?? "не назначен"}</Field>
        <Field label="Контрагент">
          {counterparty ? (
            <>
              {counterparty.description} <span className="text-onec-muted">({counterparty.code})</span>
            </>
          ) : (
            "—"
          )}
        </Field>
        <Field label="ИНН / КПП">
          {counterparty ? `${counterparty.inn ?? "—"} / ${counterparty.kpp ?? "—"}` : "—"}
        </Field>
        <Field label="Телефон">{counterparty?.phone ? formatPhone(counterparty.phone) : "—"}</Field>
        <Field label="Номер на сайте">{order.site_number ?? "—"}</Field>
        <Field label="Адрес доставки" wide>
          {order.delivery_address ?? "—"}
        </Field>
        <Field label="Комментарий" wide>
          {order.comment ?? "—"}
        </Field>
      </div>

      <h2 className="mb-1 text-[13px] font-bold">Товары ({order.items.length})</h2>
      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr>
              <th className={cn(t.th, "w-10 text-right")}>N</th>
              <th className={t.th}>Артикул</th>
              <th className={t.th}>Номенклатура</th>
              <th className={cn(t.th, "text-right")}>Количество</th>
              <th className={t.th}>Ед.</th>
              <th className={cn(t.th, "text-right")}>Цена</th>
              <th className={cn(t.th, "text-right")}>Сумма</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.LineNumber} className={t.tr}>
                <td className={cn(t.td, t.num, "text-onec-muted")}>{item.LineNumber}</td>
                <td className={cn(t.td, "whitespace-nowrap")}>{item.Артикул}</td>
                <td className={t.td}>{item.Наименование}</td>
                <td className={cn(t.td, t.num)}>{formatNumber(item.Количество)}</td>
                <td className={t.td}>{item.ЕдиницаИзмерения}</td>
                <td className={cn(t.td, t.num)}>
                  <Money value={item.Цена} decimals />
                </td>
                <td className={cn(t.td, t.num)}>
                  <Money value={item.Сумма} decimals />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-onec-panel font-bold">
              <td className={cn(t.td, "border-b-0")} colSpan={3}>
                Итого
              </td>
              <td className={cn(t.td, t.num, "border-b-0")}>{formatNumber(qtyTotal)}</td>
              <td className={cn(t.td, "border-b-0")} colSpan={2} />
              <td className={cn(t.td, t.num, "border-b-0")}>
                <Money value={order.total} decimals />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <StatusLine>
        <span>Ссылка: {order.ref_key}</span>
        <span>Внешний идентификатор (заказ на сайте): {order.external_id}</span>
        <span>Изменён: {formatDateTime(order.updated_at, { withSeconds: true })}</span>
      </StatusLine>
    </section>
  );
}
