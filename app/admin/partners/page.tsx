import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Партнёры" };

export default function Page() {
  return (
    <SectionStub
      title="Партнёры"
      description="Заявки на партнёрство: одобрение, скидка, отклонение и блокировка."
    />
  );
}
