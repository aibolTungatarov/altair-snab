import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "О компании" };

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <SectionStub title="О компании" description="История, склад и логистика, реквизиты." />
    </div>
  );
}
