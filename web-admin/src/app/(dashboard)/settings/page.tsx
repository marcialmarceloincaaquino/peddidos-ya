import { MIN_DELIVERY_RADIUS_METERS, MAX_DELIVERY_RADIUS_METERS } from "@pedidos-ya/shared";
import Link from "next/link";

import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireStaff } from "@/lib/auth/staff";

import { updateMerchant } from "./actions";

const inputClass =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const labelClass = "mb-1.5 block text-sm font-medium text-neutral-700";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireStaff();

  if (!ctx.merchantId) {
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

  const { data: merchant } = await ctx.supabase
    .from("merchants")
    .select("*")
    .eq("id", ctx.merchantId)
    .maybeSingle();

  if (!merchant) {
    return (
      <div>
        <PageHeader title="Configuración" />
        <EmptyState title="Comercio no encontrado" />
      </div>
    );
  }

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
          <span className={labelClass}>Teléfono</span>
          <input name="phone" defaultValue={merchant.phone ?? ""} className={inputClass} />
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
            name="address_line"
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
          <span className={labelClass}>Radio de entrega (metros)</span>
          <input
            name="delivery_radius_meters"
            type="number"
            min={MIN_DELIVERY_RADIUS_METERS}
            max={MAX_DELIVERY_RADIUS_METERS}
            step="100"
            required
            defaultValue={merchant.delivery_radius_meters}
            className={inputClass}
          />
        </label>

        <label className="flex items-center gap-2 pt-7">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={merchant.is_active}
            className="h-4 w-4 rounded border-neutral-300 text-brand-600"
          />
          <span className="text-sm text-neutral-700">Comercio abierto / visible</span>
        </label>

        <p className="text-xs text-neutral-500 md:col-span-2">
          Al cambiar latitud/longitud, PostGIS actualiza el punto geográfico del comercio
          automáticamente. Los clientes solo ven comercios dentro del radio configurado.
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
    </div>
  );
}
