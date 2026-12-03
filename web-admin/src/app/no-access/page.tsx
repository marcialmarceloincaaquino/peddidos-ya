import { logout } from "@/app/actions";

export default function NoAccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Peddidos Llallagua - Norte Potosí</p>
        <h1 className="mt-3 text-2xl font-bold text-neutral-900">Sin acceso al panel</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Este panel es para cuentas de <strong>comercio</strong> o <strong>administrador</strong>.
          Si sos cliente o repartidor, usá la app móvil.
        </p>

        <form action={logout} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </main>
  );
}
