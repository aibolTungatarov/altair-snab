import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Товар" };

export default async function Page({ params }: PageProps<"/catalog/[slug]">) {
  const { slug } = await params;

  return (
    <div className="container-page py-10 sm:py-14">
      <SectionStub
        title="Карточка товара"
        description={`Адрес товара: ${slug}`}
        breadcrumbs={[{ label: "Каталог", href: "/catalog" }, { label: "Товар" }]}
        note="Здесь появятся характеристики, наличие и рекомендованная цена."
      />
    </div>
  );
}
