import { cn } from "@/lib/utils";

/** Тонкая сетка-фон для тёмных блоков (CSS-градиенты, без картинок). Плавно гаснет к краям. */
export function GridPattern({ className, size = 48 }: { className?: string; size?: number }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
        backgroundSize: `${size}px ${size}px`,
        maskImage: "radial-gradient(ellipse at 70% 30%, black 20%, transparent 75%)",
        WebkitMaskImage: "radial-gradient(ellipse at 70% 30%, black 20%, transparent 75%)",
      }}
    />
  );
}
