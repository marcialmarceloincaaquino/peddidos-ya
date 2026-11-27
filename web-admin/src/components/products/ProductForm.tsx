"use client";

import type { ProductCategoryRow, ProductRow } from "@pedidos-ya/shared";
import { useActionState } from "react";

import { initialFormState, type FormState } from "@/lib/form-state";

type ProductAction = (state: FormState, formData: FormData) => Promise<FormState>;

const inputClass =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function ProductForm({
  action,
  product,
  categories,
  submitLabel,
}: {
  action: ProductAction;
  product?: ProductRow | null;
  categories: ProductCategoryRow[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <label className="sm:col-span-2">
        <span className="mb-1.5 block text-sm font-medium text-neutral-700">Nombre</span>
        <input
          name="name"
          required
          defaultValue={product?.name ?? ""}
          className={inputClass}
          placeholder="Milanesa con papas"
        />
      </label>

      <label className="sm:col-span-2">
        <span className="mb-1.5 block text-sm font-medium text-neutral-700">Descripción</span>
        <textarea
          name="description"
          rows={2}
          defaultValue={product?.description ?? ""}
          className={inputClass}
          placeholder="Guarnición, ingredientes, etc."
        />
      </label>

      <label>
        <span className="mb-1.5 block text-sm font-medium text-neutral-700">Precio</span>
        <input
          name="price"
          type="number"
          min="0"
          step="0.01"
          required
          defaultValue={product ? Number(product.price) : ""}
          className={inputClass}
          placeholder="35000"
        />
      </label>

      <label>
        <span className="mb-1.5 block text-sm font-medium text-neutral-700">Categoría</span>
        <select
          name="category_id"
          defaultValue={product?.category_id ?? ""}
          className={inputClass}
        >
          <option value="">Sin categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <label className="sm:col-span-2">
        <span className="mb-1.5 block text-sm font-medium text-neutral-700">
          URL de imagen (opcional)
        </span>
        <input
          name="image_url"
          defaultValue={product?.image_url ?? ""}
          className={inputClass}
          placeholder="https://..."
        />
      </label>

      <label className="flex items-center gap-2 sm:col-span-2">
        <input
          type="checkbox"
          name="is_available"
          defaultChecked={product?.is_available ?? true}
          className="h-4 w-4 rounded border-neutral-300 text-brand-600"
        />
        <span className="text-sm text-neutral-700">Disponible para pedir</span>
      </label>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
          {state.error}
        </p>
      ) : null}

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {pending ? "Guardando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
