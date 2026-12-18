import { Hammer } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader, type Crumb } from "@/components/shared/PageHeader";

type SectionStubProps = {
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
  /** Что появится на этой странице. */
  note?: string;
};

/** Страница-заглушка этапа 1: маршрут открывается, содержимое появится на этапе 2. */
export function SectionStub({ title, description, breadcrumbs, note }: SectionStubProps) {
  return (
    <>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} />
      <EmptyState
        icon={Hammer}
        title="Раздел готовится"
        description={note ?? "Страница появится в ближайшем обновлении демо."}
      />
    </>
  );
}
