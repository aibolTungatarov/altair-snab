import Link from "next/link";
import { ArrowLeft, ClipboardCheck, PackageCheck, Percent } from "lucide-react";

import { Logo } from "@/components/shared/Logo";
import { DEMO_NOTICE } from "@/lib/constants";

const BENEFITS = [
  { icon: Percent, title: "Партнёрские цены", text: "Персональная скидка от РРЦ сразу после одобрения заявки." },
  { icon: ClipboardCheck, title: "Заказ за пару минут", text: "Каталог с остатками, корзина и повтор прошлых заказов." },
  { icon: PackageCheck, title: "Статусы из 1С", text: "Номер документа и этап отгрузки видны в кабинете." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:flex xl:p-14">
        <span className="absolute -top-24 -right-24 size-80 rounded-full bg-white/5" aria-hidden="true" />
        <span className="absolute -bottom-32 -left-20 size-96 rounded-full bg-brand/10" aria-hidden="true" />
        <Logo tone="light" size="lg" />
        <div className="relative">
          <h2 className="max-w-md text-3xl leading-tight font-extrabold">
            Кабинет партнёра: цены, заказы и статусы в одном месте
          </h2>
          <ul className="mt-8 flex flex-col gap-5">
            {BENEFITS.map((item) => (
              <li key={item.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-white/65">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">{DEMO_NOTICE}</p>
      </aside>

      <div className="flex min-w-0 flex-col bg-background">
        <header className="flex items-center justify-between px-4 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo size="sm" />
          </div>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            На сайт
          </Link>
        </header>
        <main className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:px-8 sm:py-10">
          <div className="w-full max-w-[520px]">{children}</div>
        </main>
        <footer className="px-4 py-4 text-center text-xs text-muted-foreground sm:px-8">{DEMO_NOTICE}</footer>
      </div>
    </div>
  );
}
