"use server";

import type { ApiUpdateProductRequest, StoreProduct } from "@pedidos-ya/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";
import type { FormState } from "@/lib/form-state";

function readProductFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price"));
  const imageUrl = String(formData.get("image_url") ?? "").trim();
  const isAvailable = formData.get("is_available") === "on";

  return {
    name,
    description: description || null,
    price,
    image_url: imageUrl || null,
    is_available: isAvailable,
  };
}

function validate(fields: ReturnType<typeof readProductFields>): string | null {
  if (!fields.name) return "El nombre del producto es obligatorio.";
  if (!Number.isFinite(fields.price) || fields.price < 0) {
    return "El precio debe ser un número mayor o igual a cero.";
  }
  return null;
}

async function belongsToMerchant(productId: string, merchantId: string): Promise<boolean> {
  try {
    const product = await api.get<StoreProduct>(`/api/products/${productId}`);
    return product.store_id === merchantId;
  } catch {
    return false;
  }
}

export async function createProduct(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const ctx = await requireStaff();

  if (!ctx.merchantId) {
    return { error: "Tu cuenta no tiene un comercio asignado." };
  }

  const fields = readProductFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  try {
    await api.post<StoreProduct>("/api/products", {
      store_id: ctx.merchantId,
      ...fields,
    });
  } catch (error) {
    return { error: errorMessage(error) };
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function updateProduct(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const ctx = await requireStaff();

  if (!ctx.merchantId) {
    return { error: "Tu cuenta no tiene un comercio asignado." };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Producto inválido." };

  const fields = readProductFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  try {
    const product = await api.get<StoreProduct>(`/api/products/${id}`);
    if (product.store_id !== ctx.merchantId) {
      return { error: "El producto no pertenece a tu comercio." };
    }

    const body: ApiUpdateProductRequest = fields;
    await api.patch<StoreProduct>(`/api/products/${id}`, body);
  } catch (error) {
    return { error: errorMessage(error) };
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function toggleProductAvailability(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("next") ?? "true") === "true";

  if (!id || !ctx.merchantId) redirect("/products");

  if (!(await belongsToMerchant(id, ctx.merchantId))) {
    redirect("/products?error=" + encodeURIComponent("El producto no pertenece a tu comercio."));
  }

  try {
    await api.patch<StoreProduct>(`/api/products/${id}`, { is_available: next });
  } catch (error) {
    redirect(`/products?error=${encodeURIComponent(errorMessage(error))}`);
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  const id = String(formData.get("id") ?? "");

  if (!id || !ctx.merchantId) redirect("/products");

  if (!(await belongsToMerchant(id, ctx.merchantId))) {
    redirect("/products?error=" + encodeURIComponent("El producto no pertenece a tu comercio."));
  }

  try {
    await api.delete(`/api/products/${id}`);
  } catch (error) {
    redirect(`/products?error=${encodeURIComponent(errorMessage(error))}`);
  }

  revalidatePath("/products");
  redirect("/products");
}
