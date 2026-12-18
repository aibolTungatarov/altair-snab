import type { Metadata } from "next";

import { OnecStub } from "@/components/onec/OnecStub";

export const metadata: Metadata = { title: "Доступность базы" };

export default function Page() {
  return <OnecStub title="Доступность базы" note="Переключатель доступности, задержка ответа и адреса эндпоинтов." />;
}
