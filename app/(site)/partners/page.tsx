import type { Metadata } from "next";

import { SectionStub } from "@/components/shared/SectionStub";

export const metadata: Metadata = { title: "Партнёрам" };

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <SectionStub title="Партнёрам" description="Условия партнёрства, уровни скидок и ответы на частые вопросы." />
    </div>
  );
}
