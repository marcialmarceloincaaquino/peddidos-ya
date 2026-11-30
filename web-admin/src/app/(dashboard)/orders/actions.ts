"use server";

import type {
  ApiOrder,
  ApiUpdateOrderStatusRequest,
  OrderStatus,
} from "@pedidos-ya/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, errorMessage } from "@/lib/api";
import { requireStaff, type StaffContext } from "@/lib/auth/staff";

const STATUS_BY_ACTION: Record<string, OrderStatus> = {
  accept: "aceptado",
  ready: "listo_para_recoger",
  deliver: "entregado",
  cancel: "cancelado",
};

async function changeStatus(
  ctx: StaffContext,
  orderId: string,
  status: OrderStatus,
  reason?: string,
): Promise<string | null> {
  if (!ctx.isAdmin) {
    if (!ctx.merchantId) return "Tu cuenta no tiene un comercio asignado.";

    try {
      const order = await api.get<ApiOrder>(`/api/orders/${orderId}`);
      if (order.store_id !== ctx.merchantId) {
        return "El pedido no pertenece a tu comercio.";
      }
    } catch (error) {
      return errorMessage(error);
    }
  }

  const body: ApiUpdateOrderStatusRequest = { status };
  if (reason) body.reason = reason;

  try {
    await api.patch(`/api/orders/${orderId}/status`, body);
    return null;
  } catch (error) {
    return errorMessage(error);
  }
}

export async function updateOrderStatus(formData: FormData): Promise<void> {
  const ctx = await requireStaff();

  const orderId = String(formData.get("orderId") ?? "");
  const action = String(formData.get("action") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!orderId) redirect("/orders");

  const fail = (message: string) =>
    redirect(`/orders/${orderId}?error=${encodeURIComponent(message)}`);

  const status = STATUS_BY_ACTION[action];
  if (!status) fail("Acción inválida.");
  if (status === "cancelado" && !reason) fail("Indicá el motivo de cancelación.");

  const error = await changeStatus(ctx, orderId, status, status === "cancelado" ? reason : undefined);
  if (error) fail(error);

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  redirect(`/orders/${orderId}?ok=1`);
}

/**
 * Acción rápida desde el listado en vivo. Solo se permiten las transiciones
 * que hace el comercio: aceptar y marcar como listo.
 */
export async function quickUpdateOrderStatus(formData: FormData): Promise<void> {
  const ctx = await requireStaff();

  const orderId = String(formData.get("orderId") ?? "");
  const action = String(formData.get("action") ?? "");

  if (!orderId) return;

  const status: OrderStatus | undefined =
    action === "accept"
      ? "aceptado"
      : action === "ready"
        ? "listo_para_recoger"
        : undefined;

  if (status) {
    await changeStatus(ctx, orderId, status);
  }

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
}
