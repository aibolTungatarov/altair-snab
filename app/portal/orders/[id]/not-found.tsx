import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

export default function OrderNotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="Заказ не найден"
      description="Возможно, ссылка устарела или заказ оформлен другой компанией."
      action={
        <Button asChild variant="outline">
          <Link href="/portal/orders">К списку заказов</Link>
        </Button>
      }
    />
  );
}
