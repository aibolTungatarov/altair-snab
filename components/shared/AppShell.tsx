import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { Logo } from "@/components/shared/Logo";
import { MobileNavSheet } from "@/components/shared/MobileNavSheet";
import { SidebarNav } from "@/components/shared/SidebarNav";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { DEMO_NOTICE, type NavItem } from "@/lib/constants";

type AppShellProps = {
  /** Подпись под логотипом: «Кабинет партнёра», «Админ-панель». */
  caption: string;
  /** Куда ведёт логотип. */
  homeHref: string;
  nav: NavItem[];
  counters?: Record<string, number | undefined>;
  user: { name: string; subtitle?: string | null };
  /** Блок в нижней части боковой панели (карточка компании, скидка). */
  sidebarFooter?: React.ReactNode;
  /** Правая часть верхней панели (корзина, уведомления). */
  topbar?: React.ReactNode;
  /** Дополнительные ссылки в меню (например, «Эмулятор 1С» для администратора). */
  extraLinks?: Array<{ href: string; label: string }>;
  children: React.ReactNode;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function SidebarBody({ nav, counters, sidebarFooter, extraLinks }: Pick<AppShellProps, "nav" | "counters" | "sidebarFooter" | "extraLinks">) {
  return (
    <>
      <SidebarNav items={nav} counters={counters} />
      <div className="mt-4 flex flex-col gap-1 border-t pt-4">
        {extraLinks?.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            {link.label}
          </Link>
        ))}
        <Link
          href="/"
          className="flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          На сайт
        </Link>
      </div>
      {sidebarFooter ? <div className="mt-auto pt-4">{sidebarFooter}</div> : null}
    </>
  );
}

/** Оболочка закрытых разделов: боковое меню, верхняя панель, область содержимого. */
export function AppShell({ caption, homeHref, nav, counters, user, sidebarFooter, topbar, extraLinks, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b px-5">
          <Logo href={homeHref} size="sm" caption={caption} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
          <SidebarBody nav={nav} counters={counters} sidebarFooter={sidebarFooter} extraLinks={extraLinks} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <MobileNavSheet title={caption} header={<Logo href={homeHref} size="sm" caption={caption} />}>
              <SidebarBody nav={nav} counters={counters} sidebarFooter={sidebarFooter} extraLinks={extraLinks} />
            </MobileNavSheet>
            <Logo href={homeHref} size="sm" markOnly />
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {topbar}
            <div className="flex items-center gap-2.5 border-l pl-3 sm:pl-4">
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs font-semibold text-navy-900"
                aria-hidden="true"
              >
                {initials(user.name)}
              </span>
              <div className="hidden min-w-0 leading-tight sm:block">
                <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                {user.subtitle ? <p className="max-w-[220px] truncate text-xs text-muted-foreground">{user.subtitle}</p> : null}
              </div>
              <SignOutButton variant="icon" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
          {DEMO_NOTICE}
        </footer>
      </div>
    </div>
  );
}
