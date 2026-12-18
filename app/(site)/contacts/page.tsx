import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Контакты" };

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <SectionStub title="Контакты" description="Телефон, адрес склада, реквизиты и форма обращения." />
    </div>
  );
}
