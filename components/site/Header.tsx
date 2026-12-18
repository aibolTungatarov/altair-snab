import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";
import { MobileNavSheet } from "@/components/shared/MobileNavSheet";
import { NavLink } from "@/components/shared/NavLink";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { COMPANY_INFO, SITE_NAV } from "@/lib/constants";
import type { CurrentUser } from "@/lib/types";

function cabinetLabel(user: CurrentUser): string {
  if (user.profile.role === "admin") return "Админ-панель";
  if (user.profile.role === "manager") return "Эмулятор 1С";
  return user.company?.status === "approved" ? "Кабинет партнёра" : "Моя заявка";
}

function accountCaption(user: CurrentUser): string {
  return user.company?.name ?? user.profile.full_name;
}

/** Шапка публичного сайта: логотип, меню с активным пунктом, вход/регистрация или переход в свой раздел. */
export async function Header() {
  const user = await getCurrentUser();
  const home = homePathFor(user);

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container-page flex h-16 items-center gap-4 lg:gap-8">
        <Logo />
        <nav aria-label="Основное меню" className="hidden h-full items-stretch gap-1 lg:flex">
          {SITE_NAV.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              className="relative flex items-center px-3 text-sm whitespace-nowrap font-medium text-muted-foreground transition-colors outline-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent hover:text-foreground focus-visible:text-foreground focus-visible:after:bg-ring"
              activeClassName="text-navy-900 after:bg-brand"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {user ? null : (
            <a
              href={COMPANY_INFO.phoneHref}
              className="mr-2 hidden items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-navy-900 transition-colors hover:text-brand-hover xl:inline-flex"
            >
              <Phone className="size-4 text-brand" aria-hidden="true" />
              {COMPANY_INFO.phone}
            </a>
          )}
          {user ? (
            <>
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground xl:block" title={accountCaption(user)}>
                {accountCaption(user)}
              </span>
              <Button asChild>
                <Link href={home}>
                  {cabinetLabel(user)}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <SignOutButton variant="icon" />
            </>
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

        <div className="ml-auto lg:hidden">
          <MobileNavSheet title="Меню" side="right" header={<Logo size="sm" />}>
            <nav aria-label="Основное меню" className="flex flex-col gap-1">
              <NavLink
                href="/"
                exact
                className="rounded-lg px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-accent"
                activeClassName="bg-accent text-navy-900"
              >
                Главная
              </NavLink>
              {SITE_NAV.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-accent"
                  activeClassName="bg-accent text-navy-900"
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <a
              href={COMPANY_INFO.phoneHref}
              className="mt-4 flex items-center gap-2 rounded-lg border px-3 py-3 text-base font-semibold text-navy-900"
            >
              <Phone className="size-4 text-brand" aria-hidden="true" />
              {COMPANY_INFO.phone}
            </a>
            <div className="mt-auto flex flex-col gap-2 pt-6">
              {user ? (
                <>
                  <p className="truncate px-1 text-sm text-muted-foreground">{accountCaption(user)}</p>
                  <Button asChild size="lg">
                    <Link href={home}>{cabinetLabel(user)}</Link>
                  </Button>
                  <SignOutButton className="h-10 justify-center" />
                </>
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
