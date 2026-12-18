import Link from "next/link";

import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/constants";

type LogoProps = {
  /** Куда ведёт клик. null — без ссылки. */
  href?: string | null;
  /** light — для тёмного фона. */
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  /** Только знак, без названия. */
  markOnly?: boolean;
  /** Подпись под названием, например «Кабинет партнёра». */
  caption?: string;
  className?: string;
};

const SIZES = {
  sm: { mark: "size-7", title: "text-[15px]", caption: "text-[10px]" },
  md: { mark: "size-9", title: "text-lg", caption: "text-[11px]" },
  lg: { mark: "size-11", title: "text-2xl", caption: "text-xs" },
} as const;

export function LogoMark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={tone === "light" ? "#ffffff" : "var(--navy-900)"} fillOpacity={tone === "light" ? 0.12 : 1} />
      <path d="M16 5.5l2.7 7.8 7.8 2.7-7.8 2.7L16 26.5l-2.7-7.8-7.8-2.7 7.8-2.7z" fill="var(--brand)" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "dark", size = "md", markOnly = false, caption, className }: LogoProps) {
  const s = SIZES[size];
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={s.mark} tone={tone} />
      {markOnly ? (
        <span className="sr-only">{SITE_NAME}</span>
      ) : (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-heading font-extrabold tracking-tight whitespace-nowrap",
              s.title,
              tone === "light" ? "text-white" : "text-navy-900",
            )}
          >
            Альтаир <span className="text-brand">Снаб</span>
          </span>
          {caption ? (
            <span
              className={cn(
                "mt-1 font-medium tracking-wide uppercase",
                s.caption,
                tone === "light" ? "text-white/60" : "text-muted-foreground",
              )}
            >
              {caption}
            </span>
          ) : null}
        </span>
      )}
    </span>
  );

  if (href === null) return content;
  return (
    <Link href={href} aria-label={`${SITE_NAME} — на главную`} className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
      {content}
    </Link>
  );
}
