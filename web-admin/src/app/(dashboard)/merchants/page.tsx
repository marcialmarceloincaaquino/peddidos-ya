import { formatMoney, type ApiUser, type StoreSummary } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, buildQuery, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

import { toggleMerchantActive } from "./actions";

type StoreWithOwner = StoreSummary & { owner: ApiUser | null };

export default async function MerchantsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  let stores: StoreWithOwner[] = [];
  let loadError: string | null = null;

  try {
    const rows = await api.get<StoreSummary[]>(
      `/api/stores${buildQuery({ include_closed: 1 })}`,
    );

    const ownerIds = [...new Set(rows.map((store) => store.owner_id))];
    const owners = await Promise.all(
      ownerIds.map(async (ownerId) => {
        try {
          return await api.get<ApiUser>(`/api/users/${ownerId}`);
        } catch {
          return null;
        }
      }),
    );
    const ownerMap = new Map(
      owners.filter((owner): owner is ApiUser => owner !== null).map((owner) => [owner.id, owner]),
    );

    stores = rows.map((store) => ({ ...store, owner: ownerMap.get(store.owner_id) ?? null }));
  } catch (error) {
    loadError = errorMessage(error);
  }

  return (
    <div>
      <PageHeader
        title="Comercios"
        description="Estado, cobertura y responsables de cada comercio."
      />

      {params.error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      ) : null}

      {loadError ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      {stores.length === 0 && !loadError ? (
        <EmptyState
          title="No hay comercios"
          description="Cargá los comercios con el seed de desarrollo."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Comercio</th>
                <th className="px-4 py-3 font-medium">Responsable</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Envío</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {stores.map((merchant) => (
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
                    {merchant.category ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {formatMoney(Number(merchant.delivery_fee))}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        merchant.is_open
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {merchant.is_open ? "Abierto" : "Cerrado"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <form action={toggleMerchantActive}>
                      <input type="hidden" name="id" value={merchant.id} />
                      <input
                        type="hidden"
                        name="open"
                        value={merchant.is_open ? "false" : "true"}
                      />
                      <button className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100">
                        {merchant.is_open ? "Cerrar" : "Abrir"}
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
