import { Disc3, Drill, Hammer, HardHat, Nut, Package, Ruler, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* Изображение-заглушка товара: градиент по категории + иконка. Внешних картинок в проекте нет (SPEC §2). */

type Visual = { icon: LucideIcon; gradient: string; iconColor: string };

const BY_CATEGORY: Record<string, Visual> = {
  elektroinstrument: { icon: Drill, gradient: "from-[#e3ecf8] to-[#c9d9ee]", iconColor: "text-navy-800" },
  "ruchnoy-instrument": { icon: Hammer, gradient: "from-[#fdeee0] to-[#f9d9bd]", iconColor: "text-[#b4530f]" },
  krepezh: { icon: Nut, gradient: "from-[#eceef2] to-[#d6dae2]", iconColor: "text-[#475163]" },
  "rashodnye-materialy": { icon: Disc3, gradient: "from-[#fdf3d7] to-[#f6e2a6]", iconColor: "text-[#8a6410]" },
  "izmeritelnyy-instrument": { icon: Ruler, gradient: "from-[#e2f3ee] to-[#c3e4da]", iconColor: "text-[#17695a]" },
  "sredstva-zashchity": { icon: HardHat, gradient: "from-[#fde8e4] to-[#f8cfc7]", iconColor: "text-[#a8371f]" },
};

const BY_ICON: Record<string, string> = {
  Drill: "elektroinstrument",
  Hammer: "ruchnoy-instrument",
  Nut: "krepezh",
  Disc3: "rashodnye-materialy",
  Ruler: "izmeritelnyy-instrument",
  HardHat: "sredstva-zashchity",
};

const FALLBACK: Visual = { icon: Package, gradient: "from-[#eef1f5] to-[#dde3ea]", iconColor: "text-navy-700" };

function resolveVisual(categorySlug?: string | null, icon?: string | null): Visual {
  if (categorySlug && BY_CATEGORY[categorySlug]) return BY_CATEGORY[categorySlug];
  if (icon && BY_ICON[icon]) return BY_CATEGORY[BY_ICON[icon]];
  return FALLBACK;
}

/** Иконка категории по её slug или имени иконки lucide из БД. */
export function CategoryIcon({
  categorySlug,
  icon,
  className,
}: {
  categorySlug?: string | null;
  icon?: string | null;
  className?: string;
}) {
  const Icon = resolveVisual(categorySlug, icon).icon;
  return <Icon className={className} aria-hidden="true" />;
}

export type ProductImageProps = {
  /** slug категории товара */
  categorySlug?: string | null;
  /** имя иконки lucide из categories.icon (если slug неизвестен) */
  icon?: string | null;
  /** Название товара — для alt-текста. */
  name?: string;
  /** Подпись в углу, например бренд. */
  label?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const SIZES = {
  xs: { box: "size-10 rounded-md", icon: "size-5", stroke: 1.75 },
  sm: { box: "size-16 rounded-lg", icon: "size-7", stroke: 1.5 },
  md: { box: "aspect-[4/3] w-full rounded-xl", icon: "size-14", stroke: 1.25 },
  lg: { box: "aspect-square w-full rounded-2xl", icon: "size-28", stroke: 1 },
} as const;

export function ProductImage({ categorySlug, icon, name, label, size = "md", className }: ProductImageProps) {
  const visual = resolveVisual(categorySlug, icon);
  const s = SIZES[size];
  const Icon = visual.icon;
  const showDecor = size === "md" || size === "lg";

  return (
    <div
      role="img"
      aria-label={name ? `Изображение: ${name}` : "Изображение товара"}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br",
        visual.gradient,
        s.box,
        className,
      )}
    >
      {showDecor ? (
        <>
          <span className="absolute -top-8 -right-8 size-32 rounded-full bg-white/35" aria-hidden="true" />
          <span className="absolute -bottom-10 -left-6 size-28 rounded-full bg-white/25" aria-hidden="true" />
        </>
      ) : null}
      <Icon className={cn("relative", s.icon, visual.iconColor)} strokeWidth={s.stroke} aria-hidden="true" />
      {label && showDecor ? (
        <span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-navy-900 uppercase backdrop-blur-sm">
          {label}
        </span>
      ) : null}
    </div>
  );
}
