"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert className="size-8" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div>
        <h1 className="text-2xl font-bold">Что-то пошло не так</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Не удалось загрузить страницу. Попробуйте ещё раз — если ошибка повторится, вернитесь на главную.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => retry()}>
          Попробовать снова
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">На главную</Link>
        </Button>
      </div>
    </div>
  );
}
