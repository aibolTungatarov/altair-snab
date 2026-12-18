import type { Metadata } from "next";
import { cookies } from "next/headers";

import { ProductsTable, type ProductRow } from "@/components/onec/ProductsTable";
import { OnecTitle } from "@/components/onec/ui";
import { requireRole } from "@/lib/auth";
import { EXPORT_MARK_COOKIE, isChangedSinceExport } from "@/lib/onec/catalog";
import { listOnecProducts } from "@/lib/onec/queries";

export const metadata: Metadata = { title: "Номенклатура" };

export default async function Page() {
  await requireRole("admin", "manager");
  const [products, cookieStore] = await Promise.all([listOnecProducts(), cookies()]);
  const mark = cookieStore.get(EXPORT_MARK_COOKIE)?.value ?? null;

  const rows: ProductRow[] = products.map((product) => ({
    ...product,
    changed: isChangedSinceExport(product.updated_at, mark),
  }));

  return (
    <section>
      <OnecTitle>Номенклатура</OnecTitle>
      <ProductsTable rows={rows} />
    </section>
  );
}
