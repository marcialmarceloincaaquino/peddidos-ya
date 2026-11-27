import { formatMoney, type ProductCategoryRow, type ProductRow } from "@pedidos-ya/shared";
import Link from "next/link";

import { ProductForm } from "@/components/products/ProductForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import {
  createCategory,
  createProduct,
  deleteProduct,
  toggleProductAvailability,
} from "./actions";

interface ProductWithMerchant extends ProductRow {
  merchant: { name: string } | null;
}

export default async function ProductsPage() {
  const ctx = await requireStaff();

  let productQuery = ctx.supabase
    .from("products")
    .select("*, merchant:merchants(name)")
    .order("name", { ascending: true });

  let categoryQuery = ctx.supabase
    .from("product_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (ctx.merchantId) {
    productQuery = productQuery.eq("merchant_id", ctx.merchantId);
    categoryQuery = categoryQuery.eq("merchant_id", ctx.merchantId);
  }

  const [{ data: products }, { data: categories }] = await Promise.all([
    productQuery.returns<ProductWithMerchant[]>(),
    categoryQuery.returns<ProductCategoryRow[]>(),
  ]);

  const categoryMap = new Map((categories ?? []).map((category) => [category.id, category.name]));

  return (
    <div>
      <PageHeader
        title="Productos"
        description={
          ctx.isAdmin
            ? "Catálogo de todos los comercios (solo lectura)."
            : "Gestioná precios, disponibilidad y categorías de tu menú."
        }
      />

      {ctx.isAdmin ? (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Comercio</th>
                <th className="px-4 py-3 font-medium">Disponible</th>
                <th className="px-4 py-3 text-right font-medium">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(products ?? []).map((product) => (
                <tr key={product.id}>
                  <td className="px-4 py-3 font-medium text-neutral-800">{product.name}</td>
                  <td className="px-4 py-3 text-neutral-600">{product.merchant?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-neutral-600">{product.is_available ? "Sí" : "No"}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(Number(product.price))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !ctx.merchantId ? (
        <EmptyState
          title="Sin comercio asignado"
          description="Pedile a un administrador que vincule tu usuario a un comercio."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="lg:col-span-2">
            {(products ?? []).length === 0 ? (
              <EmptyState
                title="Todavía no hay productos"
                description="Creá tu primer producto con el formulario de la derecha."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Producto</th>
                      <th className="px-4 py-3 font-medium">Categoría</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Precio</th>
                      <th className="px-4 py-3 text-right font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {(products ?? []).map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-800">{product.name}</p>
                          {product.description ? (
                            <p className="max-w-xs truncate text-xs text-neutral-500">
                              {product.description}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">
                          {product.category_id ? categoryMap.get(product.category_id) ?? "—" : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              product.is_available
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {product.is_available ? "Disponible" : "Oculto"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">{formatMoney(Number(product.price))}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Link
                              href={`/products/${product.id}`}
                              className="text-xs font-medium text-brand-700 hover:underline"
                            >
                              Editar
                            </Link>
                            <form action={toggleProductAvailability}>
                              <input type="hidden" name="id" value={product.id} />
                              <input
                                type="hidden"
                                name="next"
                                value={product.is_available ? "false" : "true"}
                              />
                              <button className="text-xs font-medium text-neutral-600 hover:underline">
                                {product.is_available ? "Ocultar" : "Mostrar"}
                              </button>
                            </form>
                            <form action={deleteProduct}>
                              <input type="hidden" name="id" value={product.id} />
                              <button className="text-xs font-medium text-red-600 hover:underline">
                                Eliminar
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-5">
            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Nuevo producto
              </h2>
              <ProductForm
                action={createProduct}
                categories={categories ?? []}
                submitLabel="Crear producto"
              />
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Categorías
              </h2>
              <ul className="mb-3 space-y-1 text-sm text-neutral-700">
                {(categories ?? []).map((category) => (
                  <li key={category.id}>· {category.name}</li>
                ))}
                {(categories ?? []).length === 0 ? (
                  <li className="text-neutral-400">Sin categorías todavía.</li>
                ) : null}
              </ul>
              <form action={createCategory} className="flex gap-2">
                <input
                  name="name"
                  required
                  placeholder="Ej: Bebidas"
                  className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button className="rounded-xl bg-neutral-900 px-3 py-2 text-xs font-semibold text-white hover:bg-neutral-800">
                  Agregar
                </button>
              </form>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
