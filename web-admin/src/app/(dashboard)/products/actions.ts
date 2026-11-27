"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth/staff";
import type { FormState } from "@/lib/form-state";

function readProductFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price"));
  const categoryId = String(formData.get("category_id") ?? "").trim();
  const imageUrl = String(formData.get("image_url") ?? "").trim();
  const isAvailable = formData.get("is_available") === "on";

  return {
    name,
    description: description || null,
    price,
    category_id: categoryId || null,
    image_url: imageUrl || null,
    is_available: isAvailable,
  };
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

  if (!fields.name) return { error: "El nombre del producto es obligatorio." };
  if (!Number.isFinite(fields.price) || fields.price < 0) {
    return { error: "El precio debe ser un número mayor o igual a cero." };
  }

  const { error } = await ctx.supabase.from("products").insert({
    merchant_id: ctx.merchantId,
    ...fields,
  });

  if (error) return { error: error.message };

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

  if (!fields.name) return { error: "El nombre del producto es obligatorio." };
  if (!Number.isFinite(fields.price) || fields.price < 0) {
    return { error: "El precio debe ser un número mayor o igual a cero." };
  }

  const { error } = await ctx.supabase
    .from("products")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("merchant_id", ctx.merchantId);

  if (error) return { error: error.message };

  revalidatePath("/products");
  redirect("/products");
}

export async function toggleProductAvailability(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("next") ?? "true") === "true";

  if (!id || !ctx.merchantId) redirect("/products");

  await ctx.supabase
    .from("products")
    .update({ is_available: next, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("merchant_id", ctx.merchantId);

  revalidatePath("/products");
  redirect("/products");
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  const id = String(formData.get("id") ?? "");

  if (!id || !ctx.merchantId) redirect("/products");

  await ctx.supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("merchant_id", ctx.merchantId);

  revalidatePath("/products");
  redirect("/products");
}

export async function createCategory(formData: FormData): Promise<void> {
  const ctx = await requireStaff();
  const name = String(formData.get("name") ?? "").trim();

  if (!ctx.merchantId || !name) redirect("/products");

  await ctx.supabase.from("product_categories").insert({
    merchant_id: ctx.merchantId,
    name,
  });

  revalidatePath("/products");
  redirect("/products");
}
