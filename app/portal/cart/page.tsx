import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Корзина" };

export default function Page() {
  return (
    <SectionStub
      title="Корзина"
      description="Состав заказа, итоги и оформление."
    />
  );
}
