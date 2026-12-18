import Link from "next/link";

import { GridPattern } from "@/components/site/GridPattern";

type PageIntroProps = {
  eyebrow: string;
  title: React.ReactNode;
  description: React.ReactNode;
  /** Название страницы в хлебных крошках. */
  crumb: string;
  children?: React.ReactNode;
};

/** Тёмная шапка внутренних страниц: крошки, надзаголовок, h1, подводка и необязательный блок справа/снизу. */
export function PageIntro({ eyebrow, title, description, crumb, children }: PageIntroProps) {
  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      <GridPattern />
      <div className="container-page relative flex flex-col gap-10 py-12 sm:py-16 lg:flex-row lg:items-end lg:justify-between lg:py-20">
        <div className="flex max-w-3xl flex-col gap-4">
          <nav aria-label="Хлебные крошки" className="text-sm text-white/55">
            <Link href="/" className="hover:text-white">
              Главная
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-white/85" aria-current="page">
              {crumb}
            </span>
          </nav>
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-brand uppercase">
            <span className="h-px w-6 bg-current" aria-hidden="true" />
            {eyebrow}
          </p>
          <h1 className="text-[32px] leading-[1.1] font-extrabold sm:text-5xl">{title}</h1>
          <p className="text-base leading-relaxed text-white/70 sm:text-lg">{description}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
