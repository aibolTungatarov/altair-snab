"use client";

import { useState, useTransition } from "react";
import { Building2, Loader2, ShieldCheck, Store, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { demoSignInAction } from "@/app/(auth)/actions";
import { DEMO_ACCOUNTS, type DemoAccountKey } from "@/lib/constants";

const ICONS: Record<DemoAccountKey, LucideIcon> = {
  partner: Store,
  admin: ShieldCheck,
  manager: Building2,
};

const ORDER: DemoAccountKey[] = ["partner", "admin", "manager"];

/** Блок «Демо-доступ»: мгновенный вход под одной из трёх ролей. */
export function DemoAccess() {
  const [active, setActive] = useState<DemoAccountKey | null>(null);
  const [isPending, startTransition] = useTransition();

  function signIn(key: DemoAccountKey) {
    setActive(key);
    startTransition(async () => {
      const result = await demoSignInAction(key);
      if (result && !result.ok) {
        toast.error(result.error);
        setActive(null);
      }
    });
  }

  return (
    <section aria-labelledby="demo-access-title" className="rounded-xl border border-brand/30 bg-brand-soft p-4 sm:p-5">
      <h2 id="demo-access-title" className="text-base font-bold text-navy-900">
        Демо-доступ
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Войдите в один клик, чтобы посмотреть проект под нужной ролью.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {ORDER.map((key) => {
          const account = DEMO_ACCOUNTS[key];
          const Icon = ICONS[key];
          const loading = isPending && active === key;
          return (
            <button
              key={key}
              type="button"
              data-demo={key}
              disabled={isPending}
              onClick={() => signIn(key)}
              className="flex items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors outline-none hover:border-brand hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 sm:flex-col sm:items-start sm:gap-2"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy-800">
                {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Icon className="size-4" aria-hidden="true" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{account.label}</span>
                <span className="block text-xs leading-snug text-muted-foreground">{account.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
