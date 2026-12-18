import Link from "next/link";

import { commandButtonClass, OnecEmpty } from "@/components/onec/ui";

export default function NotFound() {
  return (
    <section className="max-w-xl">
      <OnecEmpty
        title="Документ не найден"
        description="Возможно, ссылка устарела или документ удалён из информационной базы."
      />
      <Link href="/1c" className={`${commandButtonClass(true)} mt-2`}>
        К списку заказов
      </Link>
    </section>
  );
}
