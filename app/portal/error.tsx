"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

export default function PortalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      icon={TriangleAlert}
      title="Не удалось загрузить данные"
      description="Проверьте соединение и попробуйте ещё раз. Если ошибка повторится, вернитесь на сводку кабинета."
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => retry()}>Попробовать снова</Button>
          <Button asChild variant="outline">
            <Link href="/portal">На сводку</Link>
          </Button>
        </div>
      }
    />
  );
}
