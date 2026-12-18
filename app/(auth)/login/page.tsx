import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck } from "lucide-react";

import { DemoAccess } from "@/components/auth/DemoAccess";
import { LoginForm } from "@/components/auth/LoginForm";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCurrentUser, resolveNextPath } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/constants";

export const metadata: Metadata = { title: "Вход в кабинет" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : null;
  const registered = params.registered === "1";

  const user = await getCurrentUser();
  if (user) redirect(resolveNextPath(next, user));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold text-navy-900">Вход в кабинет</h1>
        <p className="mt-2 text-muted-foreground">Для партнёров и сотрудников компании.</p>
      </div>

      {registered ? (
        <Alert>
          <CircleCheck aria-hidden="true" />
          <AlertDescription>Заявка отправлена. Войдите, чтобы следить за её статусом.</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-xl border bg-card p-5 sm:p-6">
        <LoginForm next={next} />
      </div>

      {DEMO_MODE ? <DemoAccess /> : null}

      <p className="text-center text-sm text-muted-foreground">
        Ещё не работаете с нами?{" "}
        <Link href="/register" className="font-medium text-link underline-offset-4 hover:underline">
          Подать заявку на партнёрство
        </Link>
      </p>
    </div>
  );
}
