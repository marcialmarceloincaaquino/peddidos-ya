import Link from "next/link";

import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "sin-acceso" ? "Tu cuenta no tiene acceso a este panel." : null;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">
            Pedidos Ya
          </p>
          <h1 className="mt-2 text-3xl font-bold text-neutral-900">Panel de gestión</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Ingresá con tu cuenta de comercio o administrador.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <LoginForm initialError={initialError} />
        </div>

        <p className="mt-6 text-center text-xs text-neutral-500">
          Demo: comercio@pedidosya.local · admin@pedidosya.local · contraseña{" "}
          <span className="font-mono font-semibold">Demo1234!</span>
        </p>

        <p className="mt-2 text-center text-xs text-neutral-400">
          Los clientes y repartidores usan la{" "}
          <Link href="/" className="text-brand-600">
            app móvil
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
