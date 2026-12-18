import { AppShell } from "@/components/shared/AppShell";
import { requireApprovedPartner } from "@/lib/auth";
import { PORTAL_NAV } from "@/lib/constants";
import { formatPercent } from "@/lib/format";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireApprovedPartner();

  return (
    <AppShell
      caption="Кабинет партнёра"
      homeHref="/portal"
      nav={PORTAL_NAV}
      user={{ name: user.profile.full_name, subtitle: user.company.name }}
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
  );
}
