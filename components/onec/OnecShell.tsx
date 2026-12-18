import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { OnecNav } from "@/components/onec/OnecNav";
import { SignOutButton } from "@/components/shared/SignOutButton";

type OnecShellProps = {
  userName: string;
  /** Показать ссылку в админ-панель (для администратора). */
  showAdminLink?: boolean;
  /** false — база «недоступна»: API обмена отвечает 503, в шапке показывается предупреждение. */
  baseAvailable?: boolean;
  children: React.ReactNode;
};

/** Оболочка «Эмулятора 1С»: жёлтая шапка, панель разделов, плотная рабочая область (SPEC §6, §8). */
export function OnecShell({ userName, showAdminLink = false, baseAvailable = true, children }: OnecShellProps) {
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

      <OnecNav />

      {baseAvailable ? null : (
        <div
          role="status"
          className="flex shrink-0 items-center gap-2 border-b border-[#e0a3a3] bg-[#fde8e8] px-3 py-1.5 text-[#8a1f1f]"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span>
            <b>База недоступна для обмена.</b> API отвечает 503, заказы с сайта не принимаются.
          </span>
          <Link href="/1c/settings" className="ml-1 text-onec-link underline underline-offset-2">
            Включить
          </Link>
        </div>
      )}

      <main className="flex-1 bg-white p-3">{children}</main>

      <footer className="flex h-7 shrink-0 items-center justify-between border-t border-onec-panel-border bg-onec-panel px-3 text-[12px] text-onec-muted">
        <span>Демонстрационный контур. Данные вымышленные</span>
        <span>Обмен с сайтом: OData /api/1c · вебхуки /api/exchange/1c</span>
      </footer>
    </div>
  );
}
