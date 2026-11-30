# Backend — API REST (Express + PostgreSQL/PostGIS)

## Estructura

```
backend/
├── database/
│   ├── schema.sql        # esquema activo: users, stores, products, orders, order_items
│   └── seed.sql          # usuarios, comercio y productos demo
├── src/
│   ├── config/env.ts     # lee DATABASE_URL del .env raíz
│   ├── db/pool.ts        # pool de pg
│   ├── http/             # errores, validación y wrapper async
│   ├── routes/           # auth, stores, orders
│   ├── services/         # lógica de negocio y transacciones
│   └── index.ts          # arranque del servidor
└── supabase/             # esquema alternativo/legado (no lo usa el API)
```

## Puesta en marcha

```bash
# Desde la raíz del monorepo
psql "$DATABASE_URL" -f backend/database/schema.sql
psql "$DATABASE_URL" -f backend/database/seed.sql
npm run dev:backend
```

- `DATABASE_URL` se lee del `.env` raíz; `backend/.env` puede sobreescribirla.
- `PORT` por defecto: `4000`.
- Healthcheck: `GET /api/health`.

## Endpoints

| Método | Ruta | Body / query |
| --- | --- | --- |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ user }` |
| `GET` | `/api/stores` | — |
| `GET` | `/api/stores/:id` | — |
| `GET` | `/api/stores/:id/products` | — |
| `POST` | `/api/orders` | `{ customer_id, store_id, items[], payment_method, cash_tendered?, delivery_address, latitude, longitude }` |
| `GET` | `/api/orders` | `?status=listo_para_recoger,en_camino&customer_id=&driver_id=&store_id=` |
| `PATCH` | `/api/orders/:id/status` | `{ status, driver_id?, reason? }` |

## Reglas garantizadas

- Precios, subtotal, envío y total se calculan en el servidor a partir de la base.
- Solo se aceptan productos disponibles del comercio solicitado.
- Pago `efectivo`: `cash_tendered` es obligatorio y debe cubrir el total.
- Transiciones de estado validadas con `ALLOWED_TRANSITIONS` de `@pedidos-ya/shared`.
- `en_camino` exige `driver_id`; `cancelado` exige `reason`.
- La ubicación de entrega se escribe como `geography(Point,4326)` con PostGIS.

## Esquema Supabase (legado)

El directorio `supabase/` contiene el esquema anterior (tablas `profiles`, `merchants`,
RPC y RLS). Se conserva como alternativa, pero el API Express trabaja únicamente con
`database/schema.sql`.
