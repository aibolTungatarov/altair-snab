import Link from "next/link";
import { SearchX } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";

export default function AdminOrderNotFound() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Заказы", href: "/admin/orders" }, { label: "Не найден" }]}
        title="Заказ не найден"
      />
      <EmptyState
        icon={SearchX}
        title="Такого заказа нет"
        description="Возможно, ссылка устарела или в ней опечатка. Найдите заказ по номеру в общем списке."
        action={
          <Button asChild variant="outline">
            <Link href="/admin/orders">Все заказы</Link>
          </Button>
        }
      />
    </>
  );
}
