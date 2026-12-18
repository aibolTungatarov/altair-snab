import { Inbox, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  /** Кнопка или ссылка с основным действием. */
  action?: React.ReactNode;
  /** compact — для таблиц и небольших карточек. */
  size?: "default" | "compact";
  className?: string;
};

/** Пустое состояние: обязательно на каждом экране со списком (SPEC §2). */
export function EmptyState({ icon: Icon = Inbox, title, description, action, size = "default", className }: EmptyStateProps) {
  const compact = size === "compact";
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 px-4 py-8" : "gap-3 rounded-xl border border-dashed bg-card px-6 py-14",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-muted text-muted-foreground",
          compact ? "size-10" : "size-14",
        )}
      >
        <Icon className={compact ? "size-5" : "size-7"} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div className="max-w-md">
        <p className={cn("font-heading font-semibold text-foreground", compact ? "text-sm" : "text-lg")}>{title}</p>
        {description ? (
          <p className={cn("mt-1 text-muted-foreground", compact ? "text-xs" : "text-sm")}>{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
