import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Профиль" };

export default function Page() {
  return (
    <SectionStub
      title="Профиль"
      description="Данные компании и контактного лица."
    />
  );
}
