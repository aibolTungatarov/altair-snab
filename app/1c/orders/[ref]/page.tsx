import type { Metadata } from "next";

import { OnecStub } from "@/components/onec/OnecStub";

export const metadata: Metadata = { title: "Заказ клиента" };

export default async function Page({ params }: PageProps<"/1c/orders/[ref]">) {
  const { ref } = await params;

  return <OnecStub title="Заказ клиента" note={`Форма документа появится после подключения обмена. Ссылка: ${ref}`} />;
}
