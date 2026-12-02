import {
  formatMoney,
  parseUtcDate,
  startOfDayInTimeZone,
  type ApiOrder,
  type OrderStatus,
} from "@pedidos-ya/shared";
import Link from "next/link";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { api, buildQuery, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

const ACTIVE_STATUSES: readonly OrderStatus[] = [
  "aceptado",
  "listo_para_recoger",
  "en_camino",
];

export default async function DashboardPage() {
  const ctx = await requireStaff();

  let orders: ApiOrder[] = [];
  let loadError: string | null = null;

  try {
    if (ctx.isAdmin || ctx.merchantId) {
      orders = await api.get<ApiOrder[]>(
        `/api/orders${buildQuery({
          store_id: ctx.merchantId ?? undefined,
          limit: 200,
        })}`,
      );
    }
  } catch (error) {
    loadError = errorMessage(error);
  }

  const startOfDay = startOfDayInTimeZone();

  const pending = orders.filter((order) => order.status === "pendiente").length;
  const active = orders.filter((order) => ACTIVE_STATUSES.includes(order.status)).length;

  const deliveredTodayOrders = orders.filter((order) => {
    const createdAt = parseUtcDate(order.created_at);
    return order.status === "entregado" && createdAt != null && createdAt >= startOfDay;
  });
  const deliveredToday = deliveredTodayOrders.length;
  const revenueToday = deliveredTodayOrders.reduce(
    (sum, order) => sum + Number(order.total),
    0,
  );
  const recent = orders.slice(0, 6);

  return (
    <div>
      <PageHeader
        title="Resumen"
        description={
          ctx.isAdmin
            ? "Estado general de la plataforma."
            : "Estado de tu comercio y pedidos recientes."
        }
      />

      {loadError ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pendientes" value={pending} hint="Esperando confirmación" />
        <StatCard label="En curso" value={active} hint="Aceptados, listos o en camino" />
        <StatCard label="Entregados hoy" value={deliveredToday} hint="Pedidos finalizados" />
        <StatCard label="Facturado hoy" value={formatMoney(revenueToday)} hint="Solo entregados" />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">Pedidos recientes</h2>
          <Link href="/orders" className="text-sm font-medium text-brand-600 hover:underline">
            Ver todos
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          {recent.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500">Todavía no hay pedidos.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Pedido</th>
                  <th className="px-4 py-3 font-medium">Comercio</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Estado</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recent.map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <Link href={`/orders/${order.id}`} className="font-medium text-brand-700">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{order.store_name ?? "—"}</td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatMoney(Number(order.total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/orders?status=pendiente"
          className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-brand-300"
        >
          <p className="text-sm font-semibold text-neutral-900">Revisar pedidos pendientes</p>
          <p className="mt-1 text-sm text-neutral-500">
            Aceptá o rechazá los pedidos que esperan confirmación.
          </p>
        </Link>
        <Link
          href={ctx.isAdmin ? "/drivers" : "/products"}
          className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-brand-300"
        >
          <p className="text-sm font-semibold text-neutral-900">
            {ctx.isAdmin ? "Gestionar repartidores" : "Actualizar el menú"}
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            {ctx.isAdmin
              ? "Revisá las cuentas y su disponibilidad."
              : "Editá precios, disponibilidad y fotos de tus productos."}
          </p>
        </Link>
      </section>
    </div>
  );
}
