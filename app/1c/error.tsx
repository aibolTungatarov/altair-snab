"use client";

import { useEffect } from "react";

import { CommandButton } from "@/components/onec/ui";

export default function OnecError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section role="alert" className="max-w-xl border border-[#e0a3a3] bg-[#fde8e8] p-3">
      <h1 className="text-[15px] font-bold text-[#8a1f1f]">Ошибка при чтении информационной базы</h1>
      <p className="mt-1">Не удалось получить данные. Повторите операцию — если ошибка сохранится, обновите страницу.</p>
      <CommandButton primary className="mt-3" onClick={() => retry()}>
        Повторить
      </CommandButton>
    </section>
  );
}
