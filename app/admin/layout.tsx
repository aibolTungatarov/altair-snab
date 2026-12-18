import { AppShell } from "@/components/shared/AppShell";
import { requireRole } from "@/lib/auth";
import { ADMIN_NAV, ROLE_LABELS } from "@/lib/constants";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin");

  return (
    <AppShell
      caption="Админ-панель"
      homeHref="/admin"
      nav={ADMIN_NAV}
      user={{ name: user.profile.full_name, subtitle: ROLE_LABELS[user.profile.role] }}
      extraLinks={[{ href: "/1c", label: "Эмулятор 1С" }]}
    >
      {children}
    </AppShell>
  );
}
