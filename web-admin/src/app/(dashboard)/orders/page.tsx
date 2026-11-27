import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  isOrderStatus,
  type PaymentMethod,
  type OrderStatus,
} from "@pedidos-ya/shared";
import Link from "next/link";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireStaff } from "@/lib/auth/staff";

interface OrderListItem {
  id: string;
  code: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  total: number;
  created_at: string;
  customer: { full_name: string } | null;
  merchant: { name: string } | null;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();
  const statusFilter = isOrderStatus(params.status) ? params.status : null;

  let query = ctx.supabase
    .from("orders")
    .select(
      "id, code, status, payment_method, total, created_at, customer:profiles!orders_customer_id_fkey(full_name), merchant:merchants(name)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (ctx.merchantId) query = query.eq("merchant_id", ctx.merchantId);
  if (statusFilter) query = query.eq("status", statusFilter);

  const { data, error } = await query.returns<OrderListItem[]>();

  return (
    <div>
      <PageHeader
        title="Pedidos"
        description="Seguimiento y gestión de pedidos en todos sus estados."
      />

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

      {params.error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      ) : null}

      {error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      ) : null}

      {(data ?? []).length === 0 ? (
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
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(data ?? []).map((order) => (
                <tr key={order.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/orders/${order.id}`} className="font-medium text-brand-700">
                      #{order.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {order.customer?.full_name ?? "—"}
                  </td>
                  {ctx.isAdmin ? (
                    <td className="px-4 py-3 text-neutral-600">{order.merchant?.name ?? "—"}</td>
                  ) : null}
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {PAYMENT_METHOD_LABELS[order.payment_method]}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-500">
                    {new Date(order.created_at).toLocaleString("es-PY", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatMoney(Number(order.total))}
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
