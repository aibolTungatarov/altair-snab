import { ArrowLeftRight, BadgePercent, ClipboardList, LayoutDashboard, Package, ShoppingCart, Building2 } from "lucide-react";

import { LogoMark } from "@/components/shared/Logo";
import { Money } from "@/components/shared/Money";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { OrderStatus } from "@/lib/types";

/*
 * Свёрстанный макет кабинета партнёра для главной страницы (SPEC §6: «вёрстка-макет, не скриншот»).
 * Данные иллюстративные и совпадают по смыслу с демо-компанией «СтройМастер».
 */

const ORDERS: { number: string; onec: string | null; date: string; total: number; status: OrderStatus }[] = [
  { number: "ЗП-001014", onec: null, date: "19.12", total: 48_312, status: "new" },
  { number: "ЗП-001013", onec: "АС00-004229", date: "18.12", total: 126_940, status: "accepted" },
  { number: "ЗП-001012", onec: "АС00-004226", date: "16.12", total: 120_120, status: "in_progress" },
  { number: "ЗП-001011", onec: "АС00-004221", date: "13.12", total: 73_288, status: "shipped" },
  { number: "ЗП-001009", onec: "АС00-004218", date: "05.12", total: 215_070, status: "completed" },
];

const NAV = [
  { icon: LayoutDashboard, label: "Сводка", active: true },
  { icon: Package, label: "Каталог" },
  { icon: ShoppingCart, label: "Корзина" },
  { icon: ClipboardList, label: "Заказы" },
  { icon: Building2, label: "Профиль" },
];

export function CabinetPreview() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-white/10 bg-background text-foreground ring-1 ring-black/5"
      role="img"
      aria-label="Макет кабинета партнёра: скидка компании, заказы и их статусы в 1С"
    >
      <div className="flex items-center gap-2 border-b bg-card px-4 py-2.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-[#f1c4b4]" />
        <span className="size-2.5 rounded-full bg-[#f3dfa6]" />
        <span className="size-2.5 rounded-full bg-[#bfe0c8]" />
        <span className="ml-3 hidden truncate rounded-md bg-muted px-3 py-1 font-mono text-[11px] text-muted-foreground sm:block">
          altair-snab.ru/portal
        </span>
      </div>

      <div className="flex" aria-hidden="true">
        <aside className="hidden w-44 shrink-0 flex-col gap-1 border-r bg-card p-3 lg:flex">
          <div className="mb-3 flex items-center gap-2 px-2 pt-1">
            <LogoMark className="size-6" />
            <span className="font-heading text-sm font-extrabold text-navy-900">Кабинет</span>
          </div>
          {NAV.map(({ icon: Icon, label, active }) => (
            <span
              key={label}
              className={
                active
                  ? "flex items-center gap-2 rounded-md bg-accent px-2 py-1.5 text-xs font-semibold text-navy-900"
                  : "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground"
              }
            >
              <Icon className="size-3.5" />
              {label}
            </span>
          ))}
        </aside>

        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-muted-foreground">ООО «СтройМастер»</p>
              <p className="font-heading text-base font-bold text-navy-900 sm:text-lg">Добрый день, Марина</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-[11px] font-medium">
              <ShoppingCart className="size-3.5 text-navy-700" />
              9 позиций · <Money value={31_870} className="font-semibold" />
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-lg border bg-brand-soft p-3">
              <p className="flex items-center gap-1 text-[11px] text-[#9a4a12]">
                <BadgePercent className="size-3.5" /> Ваша скидка
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-brand-hover">12 %</p>
              <p className="text-[10px] text-[#9a4a12]/80">уровень «Профи»</p>
            </div>
            <div className="rounded-lg border bg-card p-3">
              <p className="text-[11px] text-muted-foreground">В работе</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-navy-900">4</p>
              <p className="text-[10px] text-muted-foreground">заказа на <Money value={368_660} /></p>
            </div>
            <div className="col-span-2 rounded-lg border bg-card p-3 sm:col-span-1">
              <p className="text-[11px] text-muted-foreground">Экономия за декабрь</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-success">
                <Money value={88_640} />
              </p>
              <p className="text-[10px] text-muted-foreground">относительно РРЦ</p>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <p className="text-xs font-semibold">Последние заказы</p>
              <p className="flex items-center gap-1 text-[10px] text-success">
                <ArrowLeftRight className="size-3" /> 1С на связи
              </p>
            </div>
            <table className="w-full text-[11px]">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th className="px-3 py-1.5 font-medium">Заказ</th>
                  <th className="hidden px-3 py-1.5 font-medium sm:table-cell">Документ 1С</th>
                  <th className="px-3 py-1.5 text-right font-medium">Сумма</th>
                  <th className="px-3 py-1.5 text-right font-medium">Статус</th>
                </tr>
              </thead>
              <tbody>
                {ORDERS.map((order) => (
                  <tr key={order.number} className="border-b last:border-0">
                    <td className="px-3 py-2">
                      <span className="font-semibold text-navy-900">{order.number}</span>
                      <span className="ml-1.5 text-muted-foreground">{order.date}</span>
                    </td>
                    <td className="hidden px-3 py-2 font-mono text-[10px] text-muted-foreground sm:table-cell">
                      {order.onec ?? "передаётся…"}
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      <Money value={order.total} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <StatusBadge kind="order" status={order.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
