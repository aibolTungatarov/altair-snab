import type { Metadata } from "next";

import { OnecShell } from "@/components/onec/OnecShell";
import { requireRole } from "@/lib/auth";
import { getOnecSettings } from "@/lib/onec/db";

export const metadata: Metadata = {
  title: { default: "Эмулятор 1С", template: "%s — Эмулятор 1С" },
};

export default async function OnecLayout({ children }: LayoutProps<"/1c">) {
  const user = await requireRole("admin", "manager");
  const settings = await getOnecSettings();

  return (
    <OnecShell
      userName={user.profile.full_name}
      showAdminLink={user.profile.role === "admin"}
      baseAvailable={settings.is_available}
    >
      {children}
    </OnecShell>
  );
}
