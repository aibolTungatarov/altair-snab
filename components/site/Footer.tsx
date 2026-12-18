import Link from "next/link";

import { Logo } from "@/components/shared/Logo";
import { COMPANY_INFO, DEMO_NOTICE, SITE_NAV } from "@/lib/constants";

/** Подвал публичного сайта: навигация, контакты, пометка о демо-проекте. */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-navy-950 text-white/70">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            Оптовые поставки электроинструмента, крепежа и расходных материалов для магазинов и строительных компаний.
          </p>
        </div>

        <nav aria-label="Разделы сайта">
          <p className="mb-3 text-sm font-semibold text-white">Компания</p>
          <ul className="flex flex-col gap-2 text-sm">
            {SITE_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Партнёрам">
          <p className="mb-3 text-sm font-semibold text-white">Партнёрам</p>
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <Link href="/register" className="transition-colors hover:text-white">
                Стать партнёром
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition-colors hover:text-white">
                Вход в кабинет
              </Link>
            </li>
            <li>
              <Link href="/partners" className="transition-colors hover:text-white">
                Условия и скидки
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="mb-3 text-sm font-semibold text-white">Контакты</p>
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <a href={COMPANY_INFO.phoneHref} className="text-base font-semibold text-white transition-colors hover:text-brand">
                {COMPANY_INFO.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${COMPANY_INFO.email}`} className="transition-colors hover:text-white">
                {COMPANY_INFO.email}
              </a>
            </li>
            <li>{COMPANY_INFO.workHours}</li>
            <li>{COMPANY_INFO.warehouseAddress}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {COMPANY_INFO.legalName}
          </p>
          <p className="text-white/50">{DEMO_NOTICE}</p>
        </div>
      </div>
    </footer>
  );
}
