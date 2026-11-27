import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  buildOrderTimeline,
  formatMoney,
  isFinalStatus,
  type OrderItemRow,
  type OrderRow,
} from "@pedidos-ya/shared";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireStaff } from "@/lib/auth/staff";

import { updateOrderStatus } from "../actions";

interface OrderDetail extends OrderRow {
  customer: { id: string; full_name: string; phone: string | null } | null;
  merchant: { id: string; name: string; address_line: string; phone: string | null } | null;
  driver: { id: string; full_name: string; phone: string | null } | null;
  order_items: OrderItemRow[];
}

const buttonBase =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const feedback = await searchParams;
  const ctx = await requireStaff();

  const { data, error } = await ctx.supabase
    .from("orders")
    .select(
      "*, customer:profiles!orders_customer_id_fkey(id,full_name,phone), merchant:merchants(id,name,address_line,phone), driver:profiles!orders_driver_id_fkey(id,full_name,phone), order_items(*)",
    )
    .eq("id", id)
    .maybeSingle()
    .returns<OrderDetail | null>();

  if (error) {
    return (
      <div>
        <PageHeader title="Pedido" />
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error.message}
        </p>
      </div>
    );
  }

  if (!data) notFound();

  const order = data;
  const final = isFinalStatus(order.status);
  const timeline = buildOrderTimeline(order.status);

  return (
    <div>
      <Link href="/orders" className="text-sm font-medium text-brand-600 hover:underline">
        ← Volver a pedidos
      </Link>

      <div className="mt-3">
        <PageHeader
          title={`Pedido #${order.code}`}
          description={new Date(order.created_at).toLocaleString("es-PY")}
        >
          <StatusBadge status={order.status} />
        </PageHeader>
      </div>

      {feedback.ok ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Cambio aplicado correctamente.
        </p>
      ) : null}
      {feedback.error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {feedback.error}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Productos
          </h2>
          <table className="mt-3 w-full text-left text-sm">
            <tbody className="divide-y divide-neutral-100">
              {order.order_items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5">
                    <span className="font-medium text-neutral-800">{item.quantity}×</span>{" "}
                    {item.product_name}
                    {item.notes ? (
                      <p className="text-xs text-neutral-500">Nota: {item.notes}</p>
                    ) : null}
                  </td>
                  <td className="py-2.5 text-right text-neutral-700">
                    {formatMoney(Number(item.line_total))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="mt-4 space-y-1 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{formatMoney(Number(order.subtotal))}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Envío</dt>
              <dd>{formatMoney(Number(order.delivery_fee))}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatMoney(Number(order.total))}</dd>
            </div>
            {order.payment_method === "efectivo" && order.cash_received != null ? (
              <>
                <div className="flex justify-between pt-2">
                  <dt className="text-neutral-500">Paga con</dt>
                  <dd>{formatMoney(Number(order.cash_received))}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Cambio</dt>
                  <dd className="font-semibold text-emerald-700">
                    {formatMoney(Number(order.change_amount ?? 0))}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </section>

        <section className="space-y-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Cliente
            </h2>
            <p className="mt-2 font-medium text-neutral-900">
              {order.customer?.full_name ?? "—"}
            </p>
            <p className="text-sm text-neutral-500">{order.customer?.phone ?? "Sin teléfono"}</p>
            <p className="mt-3 text-sm text-neutral-700">{order.delivery_address_line}</p>
            {order.delivery_reference ? (
              <p className="text-sm text-neutral-500">{order.delivery_reference}</p>
            ) : null}
            {order.notes ? (
              <p className="mt-2 text-sm text-neutral-500">Nota: {order.notes}</p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Pago
            </h2>
            <p className="mt-2 text-sm text-neutral-800">
              {PAYMENT_METHOD_LABELS[order.payment_method]}
            </p>
            <p className="text-sm text-neutral-500">
              {PAYMENT_STATUS_LABELS[order.payment_status]}
            </p>
            {order.payment_proof_url ? (
              <p className="mt-2 break-all text-xs text-neutral-500">
                Comprobante: {order.payment_proof_url}
              </p>
            ) : null}

            {order.payment_method === "qr" &&
            order.payment_status === "pendiente" &&
            !final ? (
              <div className="mt-3 flex gap-2">
                <form action={updateOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="approve-payment" />
                  <button className={`${buttonBase} bg-emerald-600 text-white hover:bg-emerald-700`}>
                    Aprobar pago
                  </button>
                </form>
                <form action={updateOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="reject-payment" />
                  <button className={`${buttonBase} border border-red-200 text-red-700 hover:bg-red-50`}>
                    Rechazar
                  </button>
                </form>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Repartidor
            </h2>
            <p className="mt-2 text-sm text-neutral-800">
              {order.driver?.full_name ?? "Sin asignar"}
            </p>
            {order.driver?.phone ? (
              <p className="text-sm text-neutral-500">{order.driver.phone}</p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Progreso
          </h2>
          <ol className="mt-3 space-y-2">
            {timeline.map((step) => (
              <li key={step.status} className="flex items-center gap-3 text-sm">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    step.current
                      ? "bg-brand-500"
                      : step.reached
                        ? "bg-brand-300"
                        : "bg-neutral-200"
                  }`}
                />
                <span
                  className={
                    step.current
                      ? "font-semibold text-brand-700"
                      : step.reached
                        ? "text-neutral-700"
                        : "text-neutral-400"
                  }
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ol>
          {order.cancellation_reason ? (
            <p className="mt-3 text-sm text-red-600">Motivo: {order.cancellation_reason}</p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Acciones
          </h2>

          {final ? (
            <p className="mt-3 text-sm text-neutral-500">El pedido ya está finalizado.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {order.status === "pendiente" ? (
                <form action={updateOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="accept" />
                  <button className={`${buttonBase} bg-brand-600 text-white hover:bg-brand-700`}>
                    Aceptar pedido
                  </button>
                </form>
              ) : null}

              {order.status === "aceptado" ? (
                <form action={updateOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="ready" />
                  <button className={`${buttonBase} bg-brand-600 text-white hover:bg-brand-700`}>
                    Marcar como listo
                  </button>
                </form>
              ) : null}

              {ctx.isAdmin && order.status === "en_camino" ? (
                <form action={updateOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="deliver" />
                  <button className={`${buttonBase} bg-emerald-600 text-white hover:bg-emerald-700`}>
                    Marcar entregado
                  </button>
                </form>
              ) : null}

              <details className="w-full">
                <summary className="cursor-pointer text-sm font-medium text-red-600">
                  Cancelar pedido
                </summary>
                <form action={updateOrderStatus} className="mt-3 space-y-2">
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="action" value="cancel" />
                  <textarea
                    name="reason"
                    required
                    rows={3}
                    placeholder="Motivo obligatorio de la cancelación"
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  <button className={`${buttonBase} border border-red-200 text-red-700 hover:bg-red-50`}>
                    Confirmar cancelación
                  </button>
                </form>
              </details>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
