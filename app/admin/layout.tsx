import { AppShell } from "@/components/shared/AppShell";
import { requireRole } from "@/lib/auth";
import { getAdminCounters } from "@/lib/admin/queries";
import { ADMIN_NAV, ROLE_LABELS } from "@/lib/constants";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("admin");
  const counters = await getAdminCounters().catch(() => null);

  return (
    <AppShell
      caption="Админ-панель"
      homeHref="/admin"
      nav={ADMIN_NAV}
      counters={
        counters
          ? {
              "/admin/partners": counters.pendingCompanies,
              "/admin/exchange": counters.exchangeErrors,
              "/admin/leads": counters.newLeads,
            }
          : undefined
      }
      user={{ name: user.profile.full_name, subtitle: ROLE_LABELS[user.profile.role] }}
      extraLinks={[{ href: "/1c", label: "Эмулятор 1С" }]}
    >
      {children}
    </AppShell>
  );
}
