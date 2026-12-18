import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <section className="bg-navy-900 text-white">
      <div className="container-page flex flex-col items-start gap-6 py-20 sm:py-28">
        <p className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/80 uppercase">
          Оптовый поставщик инструмента и крепежа
        </p>
        <h1 className="max-w-3xl text-4xl leading-tight font-extrabold sm:text-5xl">
          Инструмент и крепёж оптом — с партнёрскими ценами и заказом в два клика
        </h1>
        <p className="max-w-2xl text-lg text-white/70">
          Подайте заявку, получите доступ к личному кабинету и оформляйте заказы онлайн. Каждый заказ сразу попадает в
          нашу учётную систему.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="brand" size="xl">
            <Link href="/register">
              Стать партнёром
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/catalog">Смотреть каталог</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
