"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth/staff";

export async function updateOrderStatus(formData: FormData): Promise<void> {
  const ctx = await requireStaff();

  const orderId = String(formData.get("orderId") ?? "");
  const action = String(formData.get("action") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!orderId) redirect("/orders");

  const fail = (message: string) =>
    redirect(`/orders/${orderId}?error=${encodeURIComponent(message)}`);

  switch (action) {
    case "accept": {
      const { error } = await ctx.supabase.rpc("merchant_accept_order", {
        p_order_id: orderId,
      });
      if (error) fail(error.message);
      break;
    }
    case "ready": {
      const { error } = await ctx.supabase.rpc("merchant_mark_ready", {
        p_order_id: orderId,
      });
      if (error) fail(error.message);
      break;
    }
    case "deliver": {
      const { error } = await ctx.supabase.rpc("driver_mark_delivered", {
        p_order_id: orderId,
      });
      if (error) fail(error.message);
      break;
    }
    case "cancel": {
      if (!reason) fail("Indicá el motivo de cancelación.");
      const { error } = await ctx.supabase.rpc("cancel_order", {
        p_order_id: orderId,
        p_reason: reason,
      });
      if (error) fail(error.message);
      break;
    }
    case "approve-payment": {
      const { error } = await ctx.supabase.rpc("confirm_order_payment", {
        p_order_id: orderId,
        p_approved: true,
      });
      if (error) fail(error.message);
      break;
    }
    case "reject-payment": {
      const { error } = await ctx.supabase.rpc("confirm_order_payment", {
        p_order_id: orderId,
        p_approved: false,
      });
      if (error) fail(error.message);
      break;
    }
    default:
      fail("Acción inválida.");
  }

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  redirect(`/orders/${orderId}?ok=1`);
}
