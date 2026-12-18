import type { Metadata } from "next";

import { OnecEmpty, onecTableClass as t, OnecTitle, StatusLine } from "@/components/onec/ui";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { Money } from "@/components/shared/Money";
import { requireRole } from "@/lib/auth";
import { formatDateTime, formatPhone } from "@/lib/format";
import { listOnecCounterparties } from "@/lib/onec/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Контрагенты" };

export default async function Page() {
  await requireRole("admin", "manager");
  const rows = await listOnecCounterparties();

  return (
    <section>
      <OnecTitle aside={<AutoRefresh label="Справочник обновляется автоматически" className="text-[12px] text-onec-muted" />}>
        Контрагенты
      </OnecTitle>

      {rows.length === 0 ? (
        <OnecEmpty
          title="Справочник пуст"
          description="Контрагент создаётся автоматически, когда администратор сайта одобряет заявку партнёра."
        />
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th className={t.th}>Код</th>
                <th className={t.th}>Наименование</th>
                <th className={t.th}>ИНН</th>
                <th className={t.th}>КПП</th>
                <th className={t.th}>Юридический адрес</th>
                <th className={t.th}>Телефон</th>
                <th className={t.th}>E-mail</th>
                <th className={cn(t.th, "text-right")}>Заказов</th>
                <th className={cn(t.th, "text-right")}>Сумма заказов</th>
                <th className={t.th}>Создан</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.ref_key} className={t.tr}>
                  <td className={cn(t.td, "tabular whitespace-nowrap")}>{row.code}</td>
                  <td className={cn(t.td, "font-bold")}>{row.description}</td>
                  <td className={cn(t.td, "tabular")}>{row.inn ?? "—"}</td>
                  <td className={cn(t.td, "tabular")}>{row.kpp ?? "—"}</td>
                  <td className={t.td}>{row.legal_address ?? "—"}</td>
                  <td className={cn(t.td, "whitespace-nowrap")}>{row.phone ? formatPhone(row.phone) : "—"}</td>
                  <td className={t.td}>{row.email ?? "—"}</td>
                  <td className={cn(t.td, t.num)}>{row.ordersCount}</td>
                  <td className={cn(t.td, t.num)}>
                    <Money value={row.ordersTotal} decimals />
                  </td>
                  <td className={cn(t.td, "tabular whitespace-nowrap")}>{formatDateTime(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <StatusLine>
        <span>Элементов в справочнике: {rows.length}</span>
        <span>Источник: сайт, POST /api/1c/odata/standard.odata/Catalog_Контрагенты</span>
      </StatusLine>
    </section>
  );
}
