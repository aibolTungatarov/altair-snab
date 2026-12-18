import type { Metadata } from "next";

import { CartView } from "@/components/portal/CartView";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireApprovedPartner } from "@/lib/auth";
import { getCart } from "@/lib/cart/queries";
import { minDesiredDate } from "@/lib/orders/dates";

export const metadata: Metadata = { title: "Корзина" };

export default async function PortalCartPage() {
  const user = await requireApprovedPartner();
  const cart = await getCart(user.id, user.company.discount_percent);
  const company = user.company;
  const defaultAddress = company.legal_address ?? company.city ?? "";

  return (
    <>
      <PageHeader
        title="Корзина"
        description="Проверьте количество и оформите заказ — он сразу уйдёт в 1С."
        breadcrumbs={[{ label: "Сводка", href: "/portal" }, { label: "Корзина" }]}
      />
      <CartView lines={cart.lines} defaultAddress={defaultAddress} minDate={minDesiredDate()} />
    </>
  );
}
