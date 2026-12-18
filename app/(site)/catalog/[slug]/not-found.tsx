import Link from "next/link";
import { PackageSearch } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="container-page py-16 sm:py-24">
      <EmptyState
        icon={PackageSearch}
        title="Такого товара нет в каталоге"
        description="Возможно, позицию сняли с продажи или в ссылке опечатка. Найдите товар по названию или артикулу."
        action={
          <Button asChild>
            <Link href="/catalog">Перейти в каталог</Link>
          </Button>
        }
      />
    </div>
  );
}
