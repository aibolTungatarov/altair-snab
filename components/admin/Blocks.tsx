import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Карточка-показатель дашборда. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  href?: string;
  tone?: "default" | "warning" | "danger";
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-h-8 items-center text-[13px] leading-tight font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            tone === "danger" && "bg-danger-soft text-danger",
            tone === "warning" && "bg-warning-soft text-warning",
            tone === "default" && "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="tabular mt-1 font-heading text-2xl font-bold text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      {href ? (
        <ArrowUpRight
          className="absolute right-3 bottom-3 size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  const className = "group relative rounded-lg border bg-card p-4";
  return href ? (
    <Link href={href} className={cn(className, "transition-colors hover:border-primary/30 hover:bg-accent/40")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Секция с заголовком внутри страницы или боковой панели. */
export function Section({
  title,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      <header className="flex min-h-11 items-center justify-between gap-3 border-b px-4 py-2">
        <h2 className="font-heading text-sm font-semibold text-foreground">{title}</h2>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

/** Список «подпись — значение». */
export function InfoList({
  items,
  className,
}: {
  items: Array<{ label: string; value: React.ReactNode; wide?: boolean } | null | false>;
  className?: string;
}) {
  return (
    <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2", className)}>
      {items.filter(Boolean).map((item) => {
        const row = item as { label: string; value: React.ReactNode; wide?: boolean };
        return (
          <div key={row.label} className={cn("min-w-0", row.wide && "sm:col-span-2")}>
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className="mt-0.5 text-sm break-words text-foreground">{row.value ?? "—"}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Подзаголовок внутри боковой панели. */
export function SheetSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b py-4 first:pt-0 last:border-b-0">
      <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Моноширинный идентификатор (код 1С, Ref_Key). */
export function Mono({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[12px] break-all text-foreground", className)}>{children}</span>;
}
