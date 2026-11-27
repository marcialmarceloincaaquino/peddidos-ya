import { USER_ROLE_LABELS } from "@pedidos-ya/shared";

import { logout } from "@/app/actions";
import { Sidebar } from "@/components/layout/Sidebar";
import { requireStaff } from "@/lib/auth/staff";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireStaff();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar role={ctx.profile.role} />

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-neutral-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-neutral-900">
              {ctx.profile.full_name}
            </p>
            <p className="text-xs text-neutral-500">
              {USER_ROLE_LABELS[ctx.profile.role]}
              {ctx.isAdmin ? " · acceso total" : ctx.merchantId ? " · comercio" : " · sin comercio asignado"}
            </p>
          </div>

          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100"
            >
              Cerrar sesión
            </button>
          </form>
        </header>

        <main className="mx-auto w-full max-w-6xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
