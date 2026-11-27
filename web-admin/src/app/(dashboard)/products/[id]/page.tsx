import type { ProductCategoryRow, ProductRow } from "@pedidos-ya/shared";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ProductForm } from "@/components/products/ProductForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import { deleteProduct, updateProduct } from "../actions";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireStaff();

  if (!ctx.merchantId) redirect("/products");

  const [{ data: product }, { data: categories }] = await Promise.all([
    ctx.supabase.from("products").select("*").eq("id", id).maybeSingle(),
    ctx.supabase
      .from("product_categories")
      .select("*")
      .eq("merchant_id", ctx.merchantId)
      .order("sort_order", { ascending: true })
      .returns<ProductCategoryRow[]>(),
  ]);

  if (!product) notFound();

  return (
    <div>
      <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline">
        ← Volver a productos
      </Link>

      <div className="mt-3">
        <PageHeader
          title="Editar producto"
          description={product.name}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <ProductForm
            action={updateProduct}
            product={product as ProductRow}
            categories={categories ?? []}
            submitLabel="Guardar cambios"
          />
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-red-700">
            Zona de riesgo
          </h2>
          <p className="mt-2 text-sm text-red-700">
            Eliminar el producto lo quita del menú. Los pedidos anteriores conservan su snapshot.
          </p>
          <form action={deleteProduct} className="mt-4">
            <input type="hidden" name="id" value={product.id} />
            <button className="rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100">
              Eliminar producto
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
