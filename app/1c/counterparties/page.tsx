import type { Metadata } from "next";

import { OnecStub } from "@/components/onec/OnecStub";

export const metadata: Metadata = { title: "Контрагенты" };

export default function Page() {
  return <OnecStub title="Контрагенты" note="Справочник контрагентов, пришедших с сайта." />;
}
