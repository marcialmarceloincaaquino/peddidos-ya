import {
  VEHICLE_TYPE_LABELS,
  formatDateTime,
  type ApiDriverSummary,
} from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

export default async function DriversPage() {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  let drivers: ApiDriverSummary[] = [];
  let loadError: string | null = null;

  try {
    drivers = await api.get<ApiDriverSummary[]>("/api/drivers");
  } catch (error) {
    loadError = errorMessage(error);
  }

  return (
    <div>
      <PageHeader
        title="Repartidores"
        description="Disponibilidad, vehículo y última ubicación reportada."
      />

      {loadError ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      {drivers.length === 0 && !loadError ? (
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
                <th className="px-4 py-3 font-medium">Patente</th>
                <th className="px-4 py-3 font-medium">Disponibilidad</th>
                <th className="px-4 py-3 font-medium">Ubicación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {drivers.map((driver) => {
                const mapsUrl =
                  driver.latitude != null && driver.longitude != null
                    ? `https://www.google.com/maps?q=${driver.latitude},${driver.longitude}`
                    : null;

                return (
                  <tr key={driver.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-neutral-800">{driver.full_name}</p>
                      <p className="text-xs text-neutral-500">
                        {driver.phone ?? "Sin teléfono"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {VEHICLE_TYPE_LABELS[driver.vehicle_type] ?? driver.vehicle_type}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {driver.license_plate ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          driver.is_online
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {driver.is_online ? "En línea" : "Desconectado"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {driver.updated_at ? (
                        <span className="flex flex-col">
                          <span>
                            {formatDateTime(driver.updated_at, {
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
