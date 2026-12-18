import type { Metadata } from "next";

import { OnecShell } from "@/components/onec/OnecShell";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Эмулятор 1С", template: "%s — Эмулятор 1С" },
};

export default async function OnecLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin", "manager");

  return (
    <OnecShell userName={user.profile.full_name} showAdminLink={user.profile.role === "admin"}>
      {children}
    </OnecShell>
  );
}
