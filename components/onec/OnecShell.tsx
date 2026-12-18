import Link from "next/link";

import { NavLink } from "@/components/shared/NavLink";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { ONEC_NAV } from "@/lib/constants";

type OnecShellProps = {
  userName: string;
  /** Показать ссылку в админ-панель (для администратора). */
  showAdminLink?: boolean;
  children: React.ReactNode;
};

/** Оболочка «Эмулятора 1С»: жёлтая шапка, панель разделов, плотная рабочая область (SPEC §6, §8). */
export function OnecShell({ userName, showAdminLink = false, children }: OnecShellProps) {
  return (
    <div className="theme-onec flex min-h-dvh min-w-[1024px] flex-col">
      <header className="flex h-10 shrink-0 items-center gap-4 border-b border-onec-header-border bg-onec-header px-3">
        <Link href="/1c" className="flex items-center gap-2 font-bold text-onec-text">
          <span className="flex size-6 items-center justify-center rounded-sm border border-onec-header-border bg-white/60 text-[11px] font-bold">
            УТ
          </span>
          Управление торговлей, редакция 11 (демо)
        </Link>
        <span className="text-onec-muted">Эмулятор 1С:Предприятие — демо-контур</span>
        <div className="ml-auto flex items-center gap-3">
          {showAdminLink ? (
            <Link href="/admin" className="text-onec-link underline-offset-2 hover:underline">
              Админ-панель сайта
            </Link>
          ) : null}
          <span className="font-bold">{userName}</span>
          <SignOutButton
            variant="link"
            label="Завершить работу"
            className="text-[13px] text-onec-link [&_svg]:size-3.5"
          />
        </div>
      </header>

      <nav aria-label="Разделы 1С" className="flex h-9 shrink-0 items-end gap-0.5 border-b border-onec-panel-border bg-onec-panel px-2">
        {ONEC_NAV.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            exact={item.exact}
            className="rounded-t-sm border border-b-0 border-transparent px-3 py-1.5 text-onec-text hover:bg-white/70"
            activeClassName="border-onec-panel-border bg-white font-bold"
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <main className="flex-1 bg-white p-3">{children}</main>

      <footer className="flex h-7 shrink-0 items-center justify-between border-t border-onec-panel-border bg-onec-panel px-3 text-[12px] text-onec-muted">
        <span>Демонстрационный контур. Данные вымышленные</span>
        <span>Обмен с сайтом: OData /api/1c · вебхуки /api/exchange/1c</span>
      </footer>
    </div>
  );
}
