import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Заказы" };

export default function Page() {
  return (
    <SectionStub
      title="Заказы"
      description="Все заказы компании со статусами и номерами документов 1С."
    />
  );
}
