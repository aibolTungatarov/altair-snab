import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Журнал обмена" };

export default function Page() {
  return (
    <SectionStub
      title="Журнал обмена"
      description="Запросы и ответы обмена с 1С, повтор ошибочных операций."
    />
  );
}
