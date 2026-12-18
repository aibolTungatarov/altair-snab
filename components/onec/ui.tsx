import { cn } from "@/lib/utils";

/* Примитивы плотного «учётного» интерфейса эмулятора 1С: панель команд, кнопки, поля формы, таблицы. */

export function OnecTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline gap-3">
      <h1 className="text-[17px] font-bold">{children}</h1>
      {aside ? <div className="ml-auto flex items-center gap-3 text-[12px] text-onec-muted">{aside}</div> : null}
    </div>
  );
}

export function CommandBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      role="toolbar"
      aria-label="Панель команд"
      className={cn(
        "mb-2 flex min-h-9 flex-wrap items-center gap-1.5 border border-onec-panel-border bg-onec-panel px-1.5 py-1",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CommandSeparator() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-onec-panel-border" />;
}

export const commandButtonClass = (primary = false, active = false) =>
  cn(
    "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[3px] border px-2.5 text-[13px] leading-none whitespace-nowrap text-onec-text",
    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-onec-header-border",
    "disabled:cursor-not-allowed disabled:border-onec-panel-border disabled:bg-onec-panel disabled:text-[#9a9a9a]",
    "[&_svg]:size-3.5 [&_svg]:shrink-0",
    primary
      ? "border-onec-header-border bg-onec-command-primary font-bold hover:bg-[#ffcc00]"
      : "border-[#b4b4b4] bg-onec-command hover:bg-onec-row-hover",
    active && "border-onec-header-border bg-onec-selected font-bold",
  );

type CommandButtonProps = React.ComponentProps<"button"> & { primary?: boolean };

export function CommandButton({ primary = false, className, type = "button", ...props }: CommandButtonProps) {
  return <button type={type} className={cn(commandButtonClass(primary), className)} {...props} />;
}

/** Реквизит формы документа: подпись слева, значение в рамке, как в поле ввода «только просмотр». */
export function Field({
  label,
  children,
  className,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-2", wide && "col-span-2", className)}>
      <span className="w-[132px] shrink-0 pt-1 text-onec-muted">{label}:</span>
      <span className="min-h-7 min-w-0 flex-1 border border-[#d4d4d4] bg-[#fcfcfc] px-2 py-1 break-words">{children}</span>
    </div>
  );
}

export const onecTableClass = {
  wrap: "overflow-x-auto border border-onec-panel-border",
  table: "w-full border-collapse text-[13px]",
  th: "border-r border-b border-onec-panel-border bg-onec-panel px-2 py-1 text-left font-normal whitespace-nowrap text-onec-muted last:border-r-0",
  td: "border-r border-b border-[#e4e4e4] px-2 py-1 align-middle last:border-r-0",
  tr: "odd:bg-white even:bg-onec-row-alt hover:bg-onec-row-hover",
  num: "text-right tabular whitespace-nowrap",
};

export function OnecEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="border border-onec-panel-border bg-onec-panel px-3 py-6 text-center">
      <p className="font-bold">{title}</p>
      {description ? <p className="mt-1 text-onec-muted">{description}</p> : null}
    </div>
  );
}

export function StatusLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-onec-muted">{children}</div>
  );
}
