"use server";

import type { StoreSummary } from "@pedidos-ya/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, errorMessage } from "@/lib/api";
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
  const category = String(formData.get("category") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const latitude = Number(formData.get("latitude"));
  const longitude = Number(formData.get("longitude"));
  const deliveryFee = Number(formData.get("delivery_fee"));
  const isOpen = formData.get("is_open") === "on";

  if (!name) fail("El nombre del comercio es obligatorio.");
  if (address.length < 5) fail("La dirección es obligatoria.");
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    fail("La latitud es inválida.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    fail("La longitud es inválida.");
  }
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    fail("El costo de envío debe ser un número mayor o igual a cero.");
  }

  try {
    await api.patch<StoreSummary>(`/api/stores/${merchantId}`, {
      name,
      description: description || null,
      category: category || null,
      address,
      latitude,
      longitude,
      delivery_fee: deliveryFee,
      is_open: isOpen,
    });
  } catch (error) {
    fail(errorMessage(error));
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect("/settings?saved=1");
}

/** Guarda la URL pública del QR bancario del comercio. */
export async function updateMerchantQr(formData: FormData): Promise<void> {
  const ctx = await requireStaff();

  const fail = (message: string) =>
    redirect(`/settings?error=${encodeURIComponent(message)}`);

  if (!ctx.merchantId) {
    fail("Tu cuenta no tiene un comercio asignado.");
    return;
  }

  const qrImageUrl = String(formData.get("qr_image_url") ?? "").trim();

  if (qrImageUrl) {
    try {
      const parsed = new URL(qrImageUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        fail("La URL del QR debe empezar con http:// o https://.");
      }
    } catch {
      fail("Ingresá una URL válida para la imagen del QR.");
    }
  }

  try {
    await api.patch<StoreSummary>(`/api/stores/${ctx.merchantId}/qr`, {
      qr_image_url: qrImageUrl || null,
    });
  } catch (error) {
    fail(errorMessage(error));
  }

  revalidatePath("/settings");
  revalidatePath("/orders");
  redirect("/settings?qr=1");
}
