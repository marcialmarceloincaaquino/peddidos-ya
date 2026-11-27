import {
  VEHICLE_TYPE_LABELS,
  type DriverProfileRow,
  type VehicleType,
} from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import { setDriverVerified } from "./actions";

interface DriverListItem extends DriverProfileRow {
  profile: { full_name: string; phone: string | null } | null;
}

export default async function DriversPage() {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  const { data: drivers, error } = await ctx.supabase
    .from("driver_profiles")
    .select("*, profile:profiles(full_name, phone)")
    .order("created_at", { ascending: false })
    .returns<DriverListItem[]>();

  return (
    <div>
      <PageHeader
        title="Repartidores"
        description="Verificación, disponibilidad y última ubicación reportada."
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      ) : null}

      {(drivers ?? []).length === 0 ? (
        <EmptyState
          title="No hay repartidores"
          description="Los repartidores se registran desde la app móvil."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Repartidor</th>
                <th className="px-4 py-3 font-medium">Vehículo</th>
                <th className="px-4 py-3 font-medium">Verificación</th>
                <th className="px-4 py-3 font-medium">Disponibilidad</th>
                <th className="px-4 py-3 font-medium">Ubicación</th>
                <th className="px-4 py-3 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(drivers ?? []).map((driver) => {
                const mapsUrl =
                  driver.latitude != null && driver.longitude != null
                    ? `https://www.google.com/maps?q=${driver.latitude},${driver.longitude}`
                    : null;

                return (
                  <tr key={driver.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-neutral-800">
                        {driver.profile?.full_name ?? "Repartidor"}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {driver.profile?.phone ?? "Sin teléfono"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {VEHICLE_TYPE_LABELS[driver.vehicle_type as VehicleType] ?? driver.vehicle_type}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          driver.is_verified
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {driver.is_verified ? "Verificado" : "Pendiente"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {driver.is_available ? "Disponible" : "Desconectado"}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {driver.last_location_at ? (
                        <span className="flex flex-col">
                          <span>
                            {new Date(driver.last_location_at).toLocaleString("es-PY", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {mapsUrl ? (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-brand-700 hover:underline"
                            >
                              Ver mapa
                            </a>
                          ) : null}
                        </span>
                      ) : (
                        "Sin reportar"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={setDriverVerified}>
                        <input type="hidden" name="id" value={driver.id} />
                        <input
                          type="hidden"
                          name="verified"
                          value={driver.is_verified ? "false" : "true"}
                        />
                        <button className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100">
                          {driver.is_verified ? "Quitar verificación" : "Verificar"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
