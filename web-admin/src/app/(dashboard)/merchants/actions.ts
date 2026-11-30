"use server";

import type { StoreSummary } from "@pedidos-ya/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

export async function toggleMerchantActive(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  const id = String(formData.get("id") ?? "");
  const open = String(formData.get("open") ?? "true") === "true";

  if (!id) redirect("/merchants");

  try {
    await api.patch<StoreSummary>(`/api/stores/${id}`, { is_open: open });
  } catch (error) {
    redirect(`/merchants?error=${encodeURIComponent(errorMessage(error))}`);
  }

  revalidatePath("/merchants");
  redirect("/merchants");
}
