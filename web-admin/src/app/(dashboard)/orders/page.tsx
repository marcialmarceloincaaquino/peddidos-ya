import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatDateTime,
  formatMoney,
  isOrderStatus,
  type ApiOrder,
} from "@pedidos-ya/shared";
import Link from "next/link";

import { OrdersRealtime } from "@/components/orders/OrdersRealtime";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { api, buildQuery, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

import { quickUpdateOrderStatus } from "./actions";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();
  const statusFilter = isOrderStatus(params.status) ? params.status : null;

  let orders: ApiOrder[] = [];
  let loadError: string | null = null;

  try {
    if (ctx.isAdmin || ctx.merchantId) {
      orders = await api.get<ApiOrder[]>(
        `/api/orders${buildQuery({
          store_id: ctx.merchantId ?? undefined,
          status: statusFilter ?? undefined,
          limit: 100,
        })}`,
      );
    }
  } catch (error) {
    loadError = errorMessage(error);
  }

  return (
    <div>
      <PageHeader
        title="Pedidos"
        description="Seguimiento y gestión de pedidos en todos sus estados."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          En vivo
        </span>
      </PageHeader>

      <OrdersRealtime merchantId={ctx.merchantId} />

      <div className="mb-5 flex flex-wrap gap-2">
        <Link
          href="/orders"
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
            !statusFilter ? "bg-brand-600 text-white" : "bg-white text-neutral-600 ring-1 ring-neutral-200"
          }`}
        >
          Todos
        </Link>
        {ORDER_STATUSES.map((status) => (
          <Link
            key={status}
            href={`/orders?status=${status}`}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              statusFilter === status
                ? "bg-brand-600 text-white"
                : "bg-white text-neutral-600 ring-1 ring-neutral-200"
            }`}
          >
            {ORDER_STATUS_LABELS[status]}
          </Link>
        ))}
      </div>

      {params.ok ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Estado actualizado.
        </p>
      ) : null}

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

      {orders.length === 0 ? (
        <EmptyState
          title="No hay pedidos"
          description={
            statusFilter
              ? "No hay pedidos en este estado por ahora."
              : "Cuando los clientes hagan pedidos van a aparecer acá."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                {ctx.isAdmin ? <th className="px-4 py-3 font-medium">Comercio</th> : null}
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Pago</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/orders/${order.id}`} className="font-medium text-brand-700">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {order.customer_name ?? "—"}
                  </td>
                  {ctx.isAdmin ? (
                    <td className="px-4 py-3 text-neutral-600">{order.store_name ?? "—"}</td>
                  ) : null}
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {PAYMENT_METHOD_LABELS[order.payment_method]}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-500">
                    {formatDateTime(order.created_at, {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatMoney(Number(order.total))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {order.status === "pendiente" ? (
                      <form action={quickUpdateOrderStatus} className="inline">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="action" value="accept" />
                        <button className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
                          Aceptar
                        </button>
                      </form>
                    ) : order.status === "aceptado" ? (
                      <form action={quickUpdateOrderStatus} className="inline">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="action" value="ready" />
                        <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                          Marcar listo
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-neutral-400">—</span>
                    )}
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
