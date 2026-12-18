import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2, FileText, Search } from "lucide-react";

import { OpenRow } from "@/components/onec/OpenRow";
import {
  CommandBar,
  CommandButton,
  commandButtonClass,
  CommandSeparator,
  OnecEmpty,
  onecTableClass as t,
  OnecTitle,
  StatusLine,
} from "@/components/onec/ui";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { Money } from "@/components/shared/Money";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { requireRole } from "@/lib/auth";
import { ONEC_ORDER_STATUS_META, ONEC_ORDER_STATUSES } from "@/lib/constants";
import { formatDateTime, formatMoney } from "@/lib/format";
import { listOnecOrders } from "@/lib/onec/queries";
import { cn } from "@/lib/utils";
import type { OnecOrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: { absolute: "Заказы клиентов — Эмулятор 1С" } };

function isStatus(value: unknown): value is OnecOrderStatus {
  return typeof value === "string" && (ONEC_ORDER_STATUSES as string[]).includes(value);
}

export default async function Page({ searchParams }: PageProps<"/1c">) {
  await requireRole("admin", "manager");
  const params = await searchParams;
  const status = isStatus(params.status) ? params.status : null;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  const orders = await listOnecOrders();
  const counts = new Map<OnecOrderStatus, number>();
  for (const order of orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);

  const needle = query.toLocaleLowerCase("ru-RU");
  const rows = orders.filter((order) => {
    if (status && order.status !== status) return false;
    if (!needle) return true;
    return [order.number, order.site_number, order.counterparty?.description, order.manager]
      .filter((value): value is string => Boolean(value))
      .some((value) => value.toLocaleLowerCase("ru-RU").includes(needle));
  });

  const filterHref = (next: OnecOrderStatus | null) => {
    const search = new URLSearchParams();
    if (next) search.set("status", next);
    if (query) search.set("q", query);
    const text = search.toString();
    return text ? `/1c?${text}` : "/1c";
  };
  const total = rows.reduce((acc, order) => (order.status === "cancelled" ? acc : acc + order.total), 0);

  return (
    <section>
      <OnecTitle aside={<AutoRefresh intervalMs={3000} label="Список обновляется автоматически" className="text-[12px] text-onec-muted" />}>
        Заказы клиентов
      </OnecTitle>

      <CommandBar>
        <Link href={filterHref(null)} className={commandButtonClass(false, status === null)}>
          Все ({orders.length})
        </Link>
        {ONEC_ORDER_STATUSES.map((code) => (
          <Link key={code} href={filterHref(code)} className={commandButtonClass(false, status === code)}>
            {ONEC_ORDER_STATUS_META[code].label} ({counts.get(code) ?? 0})
          </Link>
        ))}
        <CommandSeparator />
        <form action="/1c" className="ml-auto flex items-center gap-1.5">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label htmlFor="orders-search" className="sr-only">
            Поиск по номеру, контрагенту или менеджеру
          </label>
          <input
            id="orders-search"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Поиск (номер, контрагент)"
            className="h-7 w-60 border border-[#b4b4b4] bg-white px-2 outline-none focus:border-onec-header-border"
          />
          <CommandButton type="submit">
            <Search aria-hidden="true" />
            Найти
          </CommandButton>
        </form>
      </CommandBar>

      {rows.length === 0 ? (
        <OnecEmpty
          title={orders.length === 0 ? "Документов пока нет" : "По заданному отбору документов нет"}
          description={
            orders.length === 0
              ? "Заказы появятся здесь, как только партнёр оформит их на сайте."
              : "Измените отбор по статусу или строку поиска."
          }
        />
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th className={cn(t.th, "w-7")} aria-label="Состояние документа" />
                <th className={t.th}>Номер</th>
                <th className={t.th}>Дата</th>
                <th className={t.th}>Номер на сайте</th>
                <th className={t.th}>Контрагент</th>
                <th className={cn(t.th, "text-right")}>Сумма</th>
                <th className={t.th}>Статус</th>
                <th className={t.th}>Менеджер</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => {
                const isNew = order.status === "new";
                const href = `/1c/orders/${order.ref_key}`;
                return (
                  <OpenRow key={order.ref_key} href={href} className={cn(t.tr, isNew && "font-bold")}>
                    <td className={cn(t.td, "text-center")}>
                      {isNew ? (
                        <FileText className="inline size-3.5 text-onec-muted" aria-label="Не обработан" />
                      ) : (
                        <FileCheck2 className="inline size-3.5 text-[#2e7d32]" aria-label="Обработан" />
                      )}
                    </td>
                    <td className={cn(t.td, "whitespace-nowrap")}>
                      <Link href={href} className="text-onec-link underline-offset-2 hover:underline">
                        {order.number}
                      </Link>
                    </td>
                    <td className={cn(t.td, "tabular whitespace-nowrap")}>
                      {formatDateTime(order.date, { withSeconds: true })}
                    </td>
                    <td className={cn(t.td, "whitespace-nowrap")}>{order.site_number ?? "—"}</td>
                    <td className={t.td}>{order.counterparty?.description ?? "—"}</td>
                    <td className={cn(t.td, t.num)}>
                      <Money value={order.total} decimals />
                    </td>
                    <td className={t.td}>
                      <StatusBadge kind="onec" status={order.status} size="sm" />
                    </td>
                    <td className={cn(t.td, "whitespace-nowrap")}>{order.manager ?? "—"}</td>
                  </OpenRow>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <StatusLine>
        <span>Документов в списке: {rows.length}</span>
        <span>Новых (не обработано): {counts.get("new") ?? 0}</span>
        <span>Сумма без отменённых: {formatMoney(total, { alwaysDecimals: true })}</span>
        <span>Двойной щелчок по строке открывает документ</span>
      </StatusLine>
    </section>
  );
}
