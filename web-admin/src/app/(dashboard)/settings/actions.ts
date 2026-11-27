"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth/staff";

export async function updateMerchant(formData: FormData): Promise<void> {
  const ctx = await requireStaff();

  const fail = (message: string) =>
    redirect(`/settings?error=${encodeURIComponent(message)}`);

  const merchantId = ctx.merchantId;
  if (!merchantId) {
    redirect("/settings?error=" + encodeURIComponent("Tu cuenta no tiene un comercio asignado."));
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const addressLine = String(formData.get("address_line") ?? "").trim();
  const latitude = Number(formData.get("latitude"));
  const longitude = Number(formData.get("longitude"));
  const radius = Number(formData.get("delivery_radius_meters"));
  const isActive = formData.get("is_active") === "on";

  if (!name) fail("El nombre del comercio es obligatorio.");
  if (!addressLine) fail("La dirección es obligatoria.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    fail("La latitud es inválida.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    fail("La longitud es inválida.");
  }
  if (!Number.isFinite(radius) || radius < 500 || radius > 50000) {
    fail("El radio de entrega debe estar entre 500 y 50000 metros.");
  }

  const { error } = await ctx.supabase
    .from("merchants")
    .update({
      name,
      description: description || null,
      phone: phone || null,
      address_line: addressLine,
      latitude,
      longitude,
      delivery_radius_meters: Math.round(radius),
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("id", merchantId);

  if (error) fail(error.message);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect("/settings?saved=1");
}
