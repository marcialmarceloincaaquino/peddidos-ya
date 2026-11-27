"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth/staff";

export async function toggleMerchantActive(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "true") === "true";

  if (!id) redirect("/merchants");

  await ctx.supabase
    .from("merchants")
    .update({ is_active: active, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/merchants");
  redirect("/merchants");
}
