"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type NavLinkProps = {
  href: string;
  /** Активна только при точном совпадении пути (для корня раздела). */
  exact?: boolean;
  className?: string;
  activeClassName?: string;
  children: React.ReactNode;
  onClick?: () => void;
};

/** Ссылка навигации с подсветкой активного раздела (aria-current="page"). */
export function NavLink({ href, exact = false, className, activeClassName, children, onClick }: NavLinkProps) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : undefined}
      className={cn(className, active && activeClassName)}
    >
      {children}
    </Link>
  );
}
