import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";
import { MobileNavSheet } from "@/components/shared/MobileNavSheet";
import { NavLink } from "@/components/shared/NavLink";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { SITE_NAV } from "@/lib/constants";

function cabinetLabel(role: string, approved: boolean): string {
  if (role === "admin") return "Админ-панель";
  if (role === "manager") return "Эмулятор 1С";
  return approved ? "Кабинет" : "Моя заявка";
}

/** Шапка публичного сайта: логотип, меню, вход и регистрация (или переход в свой раздел). */
export async function Header() {
  const user = await getCurrentUser();
  const home = homePathFor(user);
  const label = user ? cabinetLabel(user.profile.role, user.company?.status === "approved") : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-6">
        <Logo />
        <nav aria-label="Основное меню" className="hidden items-center gap-1 md:flex">
          {SITE_NAV.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              activeClassName="text-foreground"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {user && label ? (
            <Button asChild>
              <Link href={home}>{label}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/login">Войти</Link>
              </Button>
              <Button asChild variant="brand">
                <Link href="/register">Стать партнёром</Link>
              </Button>
            </>
          )}
        </div>

        <div className="ml-auto md:hidden">
          <MobileNavSheet title="Меню" side="right" header={<Logo size="sm" />}>
            <nav aria-label="Основное меню" className="flex flex-col gap-1">
              {SITE_NAV.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-accent"
                  activeClassName="bg-accent"
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-2 pt-6">
              {user && label ? (
                <Button asChild size="lg">
                  <Link href={home}>{label}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="brand" size="lg">
                    <Link href="/register">Стать партнёром</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/login">Войти</Link>
                  </Button>
                </>
              )}
            </div>
          </MobileNavSheet>
        </div>
      </div>
    </header>
  );
}
