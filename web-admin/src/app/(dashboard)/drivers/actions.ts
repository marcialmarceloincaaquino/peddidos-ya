"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth/staff";

export async function setDriverVerified(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  if (!ctx.isAdmin) redirect("/dashboard");

  const id = String(formData.get("id") ?? "");
  const verified = String(formData.get("verified") ?? "false") === "true";

  if (!id) redirect("/drivers");

  await ctx.supabase
    .from("driver_profiles")
    .update({ is_verified: verified })
    .eq("id", id);

  revalidatePath("/drivers");
  redirect("/drivers");
}
