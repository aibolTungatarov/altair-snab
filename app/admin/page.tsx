import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Дашборд" };

export default function Page() {
  return (
    <SectionStub
      title="Дашборд"
      description="Заявки на рассмотрении, заказы, ошибки обмена и последние события."
    />
  );
}
