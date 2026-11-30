import { formatMoney, type StoreProduct, type StoreSummary } from "@pedidos-ya/shared";
import Link from "next/link";

import { ProductForm } from "@/components/products/ProductForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, buildQuery, errorMessage } from "@/lib/api";
import { requireStaff } from "@/lib/auth/staff";

import {
  createProduct,
  deleteProduct,
  toggleProductAvailability,
} from "./actions";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();

  let products: StoreProduct[] = [];
  let stores: StoreSummary[] = [];
  let loadError: string | null = null;

  try {
    if (ctx.isAdmin) {
      [products, stores] = await Promise.all([
        api.get<StoreProduct[]>(`/api/products${buildQuery({ all: 1 })}`),
        api.get<StoreSummary[]>(`/api/stores${buildQuery({ include_closed: 1 })}`),
      ]);
    } else if (ctx.merchantId) {
      products = await api.get<StoreProduct[]>(
        `/api/stores/${ctx.merchantId}/products${buildQuery({ all: 1 })}`,
      );
    }
  } catch (error) {
    loadError = errorMessage(error);
  }

  const storeNames = new Map(stores.map((store) => [store.id, store.name]));

  return (
    <div>
      <PageHeader
        title="Productos"
        description={
          ctx.isAdmin
            ? "Catálogo de todos los comercios (solo lectura)."
            : "Gestioná precios, disponibilidad y fotos de tu menú."
        }
      />

      {params.error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      ) : null}

      {loadError ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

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
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="px-4 py-3 font-medium text-neutral-800">{product.name}</td>
                  <td className="px-4 py-3 text-neutral-600">
                    {storeNames.get(product.store_id) ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{product.is_available ? "Sí" : "No"}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(Number(product.price))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && !loadError ? (
            <p className="p-6 text-sm text-neutral-500">Todavía no hay productos cargados.</p>
          ) : null}
        </div>
      ) : !ctx.merchantId ? (
        <EmptyState
          title="Sin comercio asignado"
          description="Pedile a un administrador que vincule tu usuario a un comercio."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="lg:col-span-2">
            {products.length === 0 ? (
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
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Precio</th>
                      <th className="px-4 py-3 text-right font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-800">{product.name}</p>
                          {product.description ? (
                            <p className="max-w-xs truncate text-xs text-neutral-500">
                              {product.description}
                            </p>
                          ) : null}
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

          <section>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Nuevo producto
              </h2>
              <ProductForm action={createProduct} submitLabel="Crear producto" />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
