import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GridPattern } from "@/components/site/GridPattern";
import { getCurrentUser, isApprovedPartner } from "@/lib/auth";
import { COMPANY_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";

type CtaBannerProps = {
  title?: string;
  text?: string;
  className?: string;
};

/** Финальный призыв: заявка на партнёрство (партнёру — переход в кабинет) и телефон отдела продаж. */
export async function CtaBanner({
  title = "Подключитесь к партнёрскому кабинету",
  text = "Оставьте заявку — проверим компанию за рабочий день и откроем доступ к вашим ценам и остаткам склада.",
  className,
}: CtaBannerProps) {
  const partner = isApprovedPartner(await getCurrentUser());
  return (
    <section className={cn("container-page", className)}>
      <div className="relative overflow-hidden rounded-2xl bg-navy-900 px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <GridPattern />
        <div
          className="pointer-events-none absolute -right-24 -bottom-32 size-96 rounded-full bg-brand/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-[28px] leading-tight font-extrabold sm:text-4xl">{title}</h2>
            <p className="mt-3 text-base leading-relaxed text-white/70 sm:text-lg">{text}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Button asChild variant="brand" size="xl">
              <Link href={partner ? "/portal" : "/register"}>
                {partner ? "Перейти в кабинет" : "Стать партнёром"}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="xl"
              variant="outline"
              className="border-white/25 bg-transparent text-white shadow-none hover:bg-white/10 hover:text-white"
            >
              <a href={COMPANY_INFO.phoneHref}>
                <Phone aria-hidden="true" />
                {COMPANY_INFO.phone}
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
