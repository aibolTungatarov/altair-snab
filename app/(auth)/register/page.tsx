import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { getCurrentUser, homePathFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Заявка на партнёрство" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold text-navy-900">Заявка на партнёрство</h1>
        <p className="mt-2 text-muted-foreground">
          Заполните данные компании и контактного лица. Мы проверим заявку и откроем доступ к партнёрским ценам.
        </p>
      </div>
      <div>
        <RegisterForm />
      </div>
      <p className="text-center text-sm text-muted-foreground">
        Уже есть доступ?{" "}
        <Link href="/login" className="font-medium text-link underline-offset-4 hover:underline">
          Войти в кабинет
        </Link>
      </p>
    </div>
  );
}
