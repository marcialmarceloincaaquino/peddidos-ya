import Link from "next/link";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import { updateMerchant, updateMerchantQr } from "./actions";

const inputClass =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const labelClass = "mb-1.5 block text-sm font-medium text-neutral-700";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; qr?: string; error?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();

  if (!ctx.merchantId || !ctx.merchant) {
    return (
      <div>
        <PageHeader title="Configuración" />
        <EmptyState
          title={ctx.isAdmin ? "Configuración por comercio" : "Sin comercio asignado"}
          description={
            ctx.isAdmin
              ? "Cada comercio edita su propia configuración desde su cuenta."
              : "Pedile a un administrador que vincule tu usuario a un comercio."
          }
        />
      </div>
    );
  }

  const merchant = ctx.merchant;

  return (
    <div>
      <PageHeader
        title="Configuración del comercio"
        description="Datos visibles para los clientes y reglas de entrega."
      >
        <Link
          href="/products"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Ir al menú
        </Link>
      </PageHeader>

      {params.saved ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Configuración guardada.
        </p>
      ) : null}
      {params.qr ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          QR bancario actualizado. Tus clientes ya pueden escanearlo al pagar.
        </p>
      ) : null}
      {params.error ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      ) : null}

      <form
        action={updateMerchant}
        className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 md:grid-cols-2"
      >
        <label>
          <span className={labelClass}>Nombre</span>
          <input name="name" required defaultValue={merchant.name} className={inputClass} />
        </label>

        <label>
          <span className={labelClass}>Categoría</span>
          <input
            name="category"
            defaultValue={merchant.category ?? ""}
            className={inputClass}
            placeholder="Restaurante, panadería, tienda…"
          />
        </label>

        <label className="md:col-span-2">
          <span className={labelClass}>Descripción</span>
          <textarea
            name="description"
            rows={2}
            defaultValue={merchant.description ?? ""}
            className={inputClass}
          />
        </label>

        <label className="md:col-span-2">
          <span className={labelClass}>Dirección</span>
          <input
            name="address"
            required
            defaultValue={merchant.address_line}
            className={inputClass}
          />
        </label>

        <label>
          <span className={labelClass}>Latitud</span>
          <input
            name="latitude"
            type="number"
            step="0.000001"
            required
            defaultValue={Number(merchant.latitude)}
            className={inputClass}
          />
        </label>

        <label>
          <span className={labelClass}>Longitud</span>
          <input
            name="longitude"
            type="number"
            step="0.000001"
            required
            defaultValue={Number(merchant.longitude)}
            className={inputClass}
          />
        </label>

        <label>
          <span className={labelClass}>Costo de envío (Bs.)</span>
          <input
            name="delivery_fee"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={Number(merchant.delivery_fee)}
            className={inputClass}
          />
        </label>

        <label className="flex items-center gap-2 pt-7">
          <input
            type="checkbox"
            name="is_open"
            defaultChecked={merchant.is_open}
            className="h-4 w-4 rounded border-neutral-300 text-brand-600"
          />
          <span className="text-sm text-neutral-700">Comercio abierto / visible</span>
        </label>

        <p className="text-xs text-neutral-500 md:col-span-2">
          Al cambiar latitud/longitud, PostGIS actualiza el punto geográfico del comercio
          automáticamente.
        </p>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Guardar configuración
          </button>
        </div>
      </form>

      <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">
          QR de cobro · Yape / Tigo Money / QR Simple Bolivia
        </h2>
        <p className="mt-1 text-sm text-neutral-500">
          Pegá la URL pública de la imagen de tu QR bancario para que los clientes de
          Llallagua puedan pagar por transferencia. Se muestra junto al método de pago QR.
        </p>

        <div className="mt-4 grid gap-5 md:grid-cols-[180px_1fr] md:items-start">
          <div className="flex h-[180px] w-[180px] items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-50">
            {merchant.qr_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={merchant.qr_image_url}
                alt="QR bancario del comercio"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="px-3 text-center text-xs text-neutral-400">
                Todavía no cargaste tu QR
              </span>
            )}
          </div>

          <form action={updateMerchantQr} className="space-y-3">
            <label className="block">
              <span className={labelClass}>URL de la imagen del QR</span>
              <input
                type="url"
                name="qr_image_url"
                defaultValue={merchant.qr_image_url ?? ""}
                placeholder="https://.../mi-qr.png"
                className={inputClass}
              />
            </label>
            <p className="text-xs text-neutral-500">
              Dejá el campo vacío y guardá para quitar el QR actual.
            </p>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Guardar QR bancario
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
