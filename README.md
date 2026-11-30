# Pedidos Ya — Monorepo

Plataforma de entregas a domicilio con tres actores: **clientes**, **comercios** y **repartidores**.

| Carpeta | Descripción | Stack |
| --- | --- | --- |
| `backend` | API REST, esquema PostgreSQL/PostGIS y datos demo | Node.js · Express · TypeScript · `pg` |
| `mobile-app` | App de clientes y repartidores (interfaz según rol) | Expo SDK 58 · Expo Router · NativeWind · Zustand |
| `web-admin` | Panel de comercios y administración | Next.js 16 · Tailwind 4 · `@supabase/ssr` |
| `packages/shared` | Tipos, DTOs REST y reglas de dominio compartidas | TypeScript estricto |

## Requisitos

- Node.js >= 22
- PostgreSQL con la extensión PostGIS
- Expo Go / simulador para la app móvil
- Una API key de Google Maps (opcional en desarrollo)

## Puesta en marcha

```bash
# 1. Instalar dependencias del monorepo
npm install

# 2. Crear el esquema y cargar los datos demo
psql "$DATABASE_URL" -f backend/database/schema.sql
psql "$DATABASE_URL" -f backend/database/seed.sql

# 3. Variables de entorno
#    El .env raíz ya contiene DATABASE_URL.
#    mobile-app/.env.example -> mobile-app/.env (EXPO_PUBLIC_API_URL)

# 4. API (http://localhost:4000)
npm run dev:backend

# 5. App móvil
npm run dev:mobile

# 6. Panel web (http://localhost:3000)
npm run dev:web
```

## Usuarios demo (solo entorno local)

| Rol | Email | Contraseña |
| --- | --- | --- |
| Comercio | `comercio@demo.local` | `demo1234` |
| Repartidor | `repartidor@demo.local` | `demo1234` |
| Cliente | `cliente@demo.local` | `demo1234` |

> Los usuarios demo se crean únicamente desde `backend/database/seed.sql` para desarrollo local. Nunca ejecutes ese seed contra producción.

## API REST

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Autenticación simple; devuelve usuario y rol. |
| `GET` | `/api/stores` | Comercios abiertos. |
| `GET` | `/api/stores/:id/products` | Productos disponibles de un comercio. |
| `POST` | `/api/orders` | Crea un pedido con sus items. |
| `GET` | `/api/orders` | Lista pedidos (`status`, `customer_id`, `driver_id`, `store_id`). |
| `PATCH` | `/api/orders/:id/status` | Cambia el estado validando transiciones. |

## Ciclo de vida del pedido

`pendiente → aceptado → listo_para_recoger → en_camino → entregado`

Cualquier estado no final puede pasar a `cancelado` con un motivo obligatorio. Las transiciones se validan en el API y en PostgreSQL.

## Documentación

- Reglas del proyecto: [`AGENTS.md`](./AGENTS.md)
- Backend / API: [`backend/README.md`](./backend/README.md)
- App móvil: [`mobile-app/README.md`](./mobile-app/README.md)
- Panel web: [`web-admin/README.md`](./web-admin/README.md)
