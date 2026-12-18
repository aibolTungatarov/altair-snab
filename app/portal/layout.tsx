import { CartProvider, type CartState } from "@/components/portal/CartProvider";
import { MiniCart } from "@/components/portal/MiniCart";
import { AppShell } from "@/components/shared/AppShell";
import { requireApprovedPartner } from "@/lib/auth";
import { getCart } from "@/lib/cart/queries";
import { PORTAL_NAV } from "@/lib/constants";
import { formatPercent } from "@/lib/format";

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  const user = await requireApprovedPartner();
  const cart = await getCart(user.id, user.company.discount_percent);

  const cartState: CartState = {};
  for (const line of cart.lines) {
    if (!line.product) continue;
    cartState[line.productId] = { qty: line.qty, price: line.price, basePrice: line.product.base_price };
  }

  return (
    <CartProvider initial={cartState} discountPercent={user.company.discount_percent}>
      <AppShell
        caption="Кабинет партнёра"
        homeHref="/portal"
        nav={PORTAL_NAV}
        counters={{ "/portal/cart": cart.totals.itemsCount || undefined }}
        user={{ name: user.profile.full_name, subtitle: user.company.name }}
        topbar={<MiniCart />}
        sidebarFooter={
          <div className="rounded-xl border bg-navy-50 p-4">
            <p className="truncate text-sm font-semibold text-navy-900">{user.company.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">Ваша скидка от РРЦ</p>
            <p className="font-heading text-2xl font-extrabold text-brand-hover">
              {formatPercent(user.company.discount_percent)}
            </p>
          </div>
        }
      >
        {children}
      </AppShell>
    </CartProvider>
  );
}
