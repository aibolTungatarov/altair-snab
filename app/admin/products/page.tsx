import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Товары" };

export default function Page() {
  return (
    <SectionStub
      title="Товары"
      description="Цены и остатки приходят из 1С и здесь доступны только для чтения."
    />
  );
}
