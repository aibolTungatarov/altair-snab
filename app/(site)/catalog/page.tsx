import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Каталог" };

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <SectionStub title="Каталог" description="Категории, поиск и карточки товаров с рекомендованной розничной ценой." />
    </div>
  );
}
