import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Заказ" };

export default async function Page({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;

  return (
    <SectionStub
      title="Заказ"
      description={`Идентификатор: ${id}`}
      breadcrumbs={[{ label: "Заказы", href: "/admin/orders" }, { label: "Заказ" }]}
      note="Здесь появятся состав заказа, история и связанные записи журнала обмена."
    />
  );
}
