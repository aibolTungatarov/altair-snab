import type { Metadata } from "next";

import { OnecStub } from "@/components/onec/OnecStub";

export const metadata: Metadata = { title: "Номенклатура" };

export default function Page() {
  return <OnecStub title="Номенклатура" note="Справочник номенклатуры с ценами и остатками." />;
}
