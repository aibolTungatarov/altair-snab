"use client";

import { useRouter } from "next/navigation";

/** Строка списка: двойной щелчок открывает документ, как в учётной системе. */
export function OpenRow({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <tr className={className} onDoubleClick={() => router.push(href)}>
      {children}
    </tr>
  );
}
