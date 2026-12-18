import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Заказ" };

export default async function Page({ params }: PageProps<"/portal/orders/[id]">) {
  const { id } = await params;

  return (
    <SectionStub
      title="Заказ"
      description={`Идентификатор: ${id}`}
      breadcrumbs={[{ label: "Заказы", href: "/portal/orders" }, { label: "Заказ" }]}
      note="Здесь появятся таймлайн статусов, позиции и итоги заказа."
    />
  );
}
