"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      icon={TriangleAlert}
      title="Не удалось загрузить данные"
      description="База данных не ответила или произошла ошибка на сервере. Попробуйте ещё раз через несколько секунд."
      action={<Button onClick={() => retry()}>Повторить</Button>}
    />
  );
}
