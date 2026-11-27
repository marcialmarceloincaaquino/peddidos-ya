# Backend (Supabase)

La API se compone de:

- **PostgREST** (REST automático sobre las tablas con RLS).
- **Realtime** (cambios en `orders`, `order_status_history`, `driver_locations`).
- **Storage** (comprobantes QR y fotos de productos).
- **RPC de PostgreSQL** para toda la lógica transaccional sensible.

## Estructura

```
backend/
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 0001_extensions_and_enums.sql
│   │   ├── 0002_tables.sql
│   │   ├── 0003_functions_and_triggers.sql
│   │   ├── 0004_rls_policies.sql
│   │   └── 0005_storage_and_realtime.sql
│   └── seed.sql
└── src/types/            # tipos generados (db:types)
```

## Puesta en marcha

```bash
npm run db:start     # levanta Supabase local (Docker)
npm run db:reset     # aplica migraciones + seed
npm run db:types     # genera tipos desde la base local
```

Las claves locales se obtienen con `npx supabase status` y se copian a
`mobile-app/.env` y `web-admin/.env.local`.

## API RPC

| Función | Quién la usa | Descripción |
| --- | --- | --- |
| `create_order` | cliente | Crea el pedido, valida radio de entrega, precios y efectivo. |
| `nearby_merchants` | cliente | Comercios activos dentro de un radio (PostGIS). |
| `nearby_drivers` | admin / cliente | Repartidores disponibles cercanos. |
| `available_orders_for_driver` | repartidor | Pedidos `listo_para_recoger` cercanos al repartidor. |
| `merchant_accept_order` | comercio | `pendiente → aceptado`. |
| `merchant_mark_ready` | comercio | `aceptado → listo_para_recoger`. |
| `driver_accept_order` | repartidor | `listo_para_recoger → en_camino` (asigna driver). |
| `driver_mark_delivered` | repartidor | `en_camino → entregado`. |
| `cancel_order` | cliente/comercio/repartidor/admin | Cancela con motivo obligatorio. |
| `confirm_order_payment` | comercio/admin | Aprueba o rechaza un pago QR. |
| `attach_payment_proof` | cliente | Asocia el comprobante subido a Storage. |
| `driver_update_location` | repartidor | Guarda posición actual + histórico. |
| `set_driver_availability` | repartidor | Se pone disponible / no disponible. |

## Reglas garantizadas en la base de datos

- Transiciones de estado válidas (`enforce_order_transition`).
- Motivo obligatorio para cancelar.
- El total siempre se calcula desde los ítems (`refresh_order_totals`).
- En efectivo, el monto recibido debe cubrir el total y el cambio se calcula solo.
- Un pedido no puede estar `en_camino` sin repartidor.
- El radio de entrega se valida con `ST_DWithin` sobre `geography`.
- RLS por rol: un cliente solo ve sus pedidos; un comercio solo los suyos.

## Realtime en la app móvil

```ts
supabase
  .channel(`order:${orderId}`)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, handler)
  .subscribe();
```

## Notas

- PostGIS se instala en el esquema `extensions` (convención Supabase).
- Las columnas `latitude` / `longitude` son la interfaz de escritura; un trigger
  mantiene sincronizada la columna autoritativa `location geography(Point,4326)`.
- `npm run db:types` escribe en `src/types/database.generated.ts`; el contrato
  consumido por las apps es `packages/shared/src/types/database.ts`.
