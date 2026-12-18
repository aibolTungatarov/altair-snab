import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Каталог" };

export default function Page() {
  return (
    <SectionStub
      title="Каталог"
      description="Товары с вашей ценой, остатками и добавлением в корзину."
    />
  );
}
