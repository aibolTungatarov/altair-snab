import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Обращения" };

export default function Page() {
  return (
    <SectionStub
      title="Обращения"
      description="Обращения с сайта и отметка об обработке."
    />
  );
}
