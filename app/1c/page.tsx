import type { Metadata } from "next";

import { OnecStub } from "@/components/onec/OnecStub";

export const metadata: Metadata = { title: "Заказы клиентов" };

export default function Page() {
  return <OnecStub title="Заказы клиентов" note="Список документов появится после подключения обмена." />;
}
