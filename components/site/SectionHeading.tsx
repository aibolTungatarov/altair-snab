import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  tone?: "dark" | "light";
  /** Уровень заголовка: h1 для первого экрана внутренних страниц. */
  as?: "h1" | "h2";
  action?: React.ReactNode;
  className?: string;
};

/** Заголовок секции публичного сайта: надзаголовок, заголовок, подводка и действие справа. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  as: Tag = "h2",
  action,
  className,
}: SectionHeadingProps) {
  const light = tone === "light";
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" ? "items-center text-center" : action ? "md:flex-row md:items-end md:justify-between" : "items-start",
        className,
      )}
    >
      <div className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "items-center")}>
        {eyebrow ? (
          <p
            className={cn(
              "inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase",
              light ? "text-brand" : "text-brand-hover",
            )}
          >
            <span className="h-px w-6 bg-current" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <Tag
          className={cn(
            "font-extrabold",
            Tag === "h1" ? "text-[32px] leading-[1.1] sm:text-5xl" : "text-[28px] leading-tight sm:text-4xl",
            light ? "text-white" : "text-navy-900",
          )}
        >
          {title}
        </Tag>
        {description ? (
          <p className={cn("text-base leading-relaxed sm:text-lg", light ? "text-white/70" : "text-muted-foreground")}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
