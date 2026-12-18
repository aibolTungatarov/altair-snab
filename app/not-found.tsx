import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-16 text-center">
      <Logo />
      <div className="flex flex-col items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-navy-50 text-navy-800">
          <Compass className="size-8" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <p className="font-heading text-6xl font-extrabold text-navy-900">404</p>
        <h1 className="text-2xl font-bold">Такой страницы нет</h1>
        <p className="max-w-md text-muted-foreground">
          Возможно, ссылка устарела или в адресе опечатка. Вернитесь на главную или откройте каталог.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/">На главную</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/catalog">Открыть каталог</Link>
        </Button>
      </div>
    </div>
  );
}
