import type { MerchantRow } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import { toggleMerchantActive } from "./actions";

interface MerchantListItem extends MerchantRow {
  owner: { full_name: string; phone: string | null } | null;
}

export default async function MerchantsPage() {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  const { data: merchants, error } = await ctx.supabase
    .from("merchants")
    .select("*, owner:profiles!merchants_owner_id_fkey(full_name, phone)")
    .order("created_at", { ascending: false })
    .returns<MerchantListItem[]>();

  return (
    <div>
      <PageHeader
        title="Comercios"
        description="Estado, cobertura y responsables de cada comercio."
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      ) : null}

      {(merchants ?? []).length === 0 ? (
        <EmptyState
          title="No hay comercios"
          description="Creá el primero desde Supabase Studio o con el seed de desarrollo."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Comercio</th>
                <th className="px-4 py-3 font-medium">Responsable</th>
                <th className="px-4 py-3 font-medium">Cobertura</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(merchants ?? []).map((merchant) => (
                <tr key={merchant.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-neutral-800">{merchant.name}</p>
                    <p className="text-xs text-neutral-500">{merchant.address_line}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {merchant.owner?.full_name ?? "—"}
                    <p className="text-xs text-neutral-500">{merchant.owner?.phone ?? ""}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {merchant.delivery_radius_meters / 1000} km · ★ {Number(merchant.rating).toFixed(1)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        merchant.is_active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {merchant.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <form action={toggleMerchantActive}>
                      <input type="hidden" name="id" value={merchant.id} />
                      <input
                        type="hidden"
                        name="active"
                        value={merchant.is_active ? "false" : "true"}
                      />
                      <button className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100">
                        {merchant.is_active ? "Desactivar" : "Activar"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
