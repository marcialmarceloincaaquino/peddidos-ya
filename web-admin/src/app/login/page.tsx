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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/fondo-llallagua.jpeg')" }}
      />
      <div aria-hidden className="absolute inset-0 bg-black/55 backdrop-blur-xs" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-200">
            Pedidos Llallagua - Norte Potosí
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white drop-shadow-lg">Panel de gestión</h1>
          <p className="mt-2 text-sm text-neutral-200 drop-shadow">
            Ingresá con tu cuenta de comercio o administrador.
          </p>
        </div>

        <div className="rounded-2xl border border-white/40 bg-white/95 p-6 shadow-2xl backdrop-blur-md">
          <LoginForm initialError={initialError} />
        </div>

        <p className="mt-6 text-center text-xs text-neutral-200">
          Los clientes y repartidores usan la{" "}
          <Link href="/" className="text-brand-200 underline-offset-2 hover:underline">
            app móvil
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
