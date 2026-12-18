"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { signOutAction } from "@/lib/auth-actions";

type SignOutButtonProps = {
  /** icon — только иконка; menu — строка меню; link — текстовая ссылка. */
  variant?: "button" | "icon" | "menu" | "link";
  label?: string;
  className?: string;
};

const VARIANTS = {
  button:
    "inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
  icon: "inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground",
  menu: "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground",
  link: "inline-flex items-center gap-1.5 text-sm underline-offset-4 hover:underline",
} as const;

/** Выход из аккаунта (Server Action signOutAction) с переходом на /login. */
export function SignOutButton({ variant = "button", label = "Выйти", className }: SignOutButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => signOutAction())}
      aria-label={variant === "icon" ? label : undefined}
      title={variant === "icon" ? label : undefined}
      className={cn(
        "transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60",
        VARIANTS[variant],
        className,
      )}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="size-4" aria-hidden="true" />
      )}
      {variant === "icon" ? null : label}
    </button>
  );
}
