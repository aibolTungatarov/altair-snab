import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Сводка" };

export default function Page() {
  return (
    <SectionStub
      title="Сводка"
      description="Скидка компании, заказы в работе и быстрые действия."
    />
  );
}
