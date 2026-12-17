import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar · Gastos de la Casa" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-700 text-2xl text-white">
          $
        </div>
        <h1 className="text-2xl font-semibold">Gastos de la Casa</h1>
        <p className="text-slate-600">Entra con tu correo. Te llega un enlace y un código.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
