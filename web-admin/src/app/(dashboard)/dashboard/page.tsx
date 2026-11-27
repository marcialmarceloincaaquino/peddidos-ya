import {
  formatMoney,
  type OrderStatus,
} from "@pedidos-ya/shared";
import Link from "next/link";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireStaff, type StaffContext } from "@/lib/auth/staff";

type RecentOrder = {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  created_at: string;
  merchant: { name: string } | null;
};

async function countByStatuses(
  ctx: StaffContext,
  statuses: OrderStatus[],
  since?: Date,
): Promise<number> {
  let query = ctx.supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .in("status", statuses);

  if (ctx.merchantId) query = query.eq("merchant_id", ctx.merchantId);
  if (since) query = query.gte("created_at", since.toISOString());

  const { count } = await query;
  return count ?? 0;
}

export default async function DashboardPage() {
  const ctx = await requireStaff();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [pending, active, deliveredToday] = await Promise.all([
    countByStatuses(ctx, ["pendiente"]),
    countByStatuses(ctx, ["aceptado", "listo_para_recoger", "en_camino"]),
    countByStatuses(ctx, ["entregado"], startOfDay),
  ]);

  let revenueQuery = ctx.supabase
    .from("orders")
    .select("total")
    .eq("status", "entregado")
    .gte("created_at", startOfDay.toISOString());

  if (ctx.merchantId) revenueQuery = revenueQuery.eq("merchant_id", ctx.merchantId);

  const { data: revenueRows } = await revenueQuery.returns<{ total: number }[]>();
  const revenueToday = (revenueRows ?? []).reduce((sum, row) => sum + Number(row.total), 0);

  let recentQuery = ctx.supabase
    .from("orders")
    .select("id, code, status, total, created_at, merchant:merchants(name)")
    .order("created_at", { ascending: false })
    .limit(6);

  if (ctx.merchantId) recentQuery = recentQuery.eq("merchant_id", ctx.merchantId);

  const { data: recent } = await recentQuery.returns<RecentOrder[]>();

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
          {(recent ?? []).length === 0 ? (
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
                {(recent ?? []).map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <Link href={`/orders/${order.id}`} className="font-medium text-brand-700">
                        #{order.code}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{order.merchant?.name ?? "—"}</td>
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
              ? "Verificá cuentas y revisá su disponibilidad."
              : "Editá precios, disponibilidad y fotos de tus productos."}
          </p>
        </Link>
      </section>
    </div>
  );
}
