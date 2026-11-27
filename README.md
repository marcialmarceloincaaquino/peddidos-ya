# Pedidos Ya — Monorepo

Plataforma de entregas a domicilio con tres actores: **clientes**, **comercios** y **repartidores**.

| Carpeta | Descripción | Stack |
| --- | --- | --- |
| `backend` | Base de datos, migraciones, RLS, RPC y Realtime | Supabase · PostgreSQL · PostGIS |
| `mobile-app` | App de clientes y repartidores (interfaz según rol) | Expo SDK 58 · Expo Router · NativeWind · Zustand |
| `web-admin` | Panel de comercios y administración | Next.js 16 · Tailwind 4 · `@supabase/ssr` |
| `packages/shared` | Tipos y reglas de dominio compartidas | TypeScript estricto |

## Requisitos

- Node.js >= 22
- Docker Desktop (para Supabase local)
- Expo Go / simulador para la app móvil
- Una API key de Google Maps (opcional para desarrollo con Apple Maps en iOS)

## Puesta en marcha

```bash
# 1. Instalar dependencias del monorepo
npm install

# 2. Levantar Supabase local y aplicar migraciones + datos demo
npm run db:start
npm run db:reset

# 3. Copiar variables de entorno
#    backend/.env.example        -> backend/.env
#    mobile-app/.env.example     -> mobile-app/.env
#    web-admin/.env.example      -> web-admin/.env.local
#    (las claves se obtienen con `npx supabase status`)

# 4. Panel web
npm run dev:web

# 5. App móvil
npm run dev:mobile
```

## Usuarios demo (solo entorno local)

| Rol | Email | Contraseña |
| --- | --- | --- |
| Admin | `admin@pedidosya.local` | `Demo1234!` |
| Comercio | `comercio@pedidosya.local` | `Demo1234!` |
| Repartidor | `repartidor@pedidosya.local` | `Demo1234!` |
| Cliente | `cliente@pedidosya.local` | `Demo1234!` |

> Los usuarios demo se crean únicamente desde `backend/supabase/seed.sql` para desarrollo local. Nunca ejecutes ese seed contra producción.

## Ciclo de vida del pedido

`pendiente → aceptado → listo_para_recoger → en_camino → entregado`

Cualquier estado no final puede pasar a `cancelado` con un motivo obligatorio. Las transiciones se validan en PostgreSQL.

## Documentación

- Reglas del proyecto: [`AGENTS.md`](./AGENTS.md)
- Backend / Supabase: [`backend/README.md`](./backend/README.md)
- App móvil: [`mobile-app/README.md`](./mobile-app/README.md)
- Panel web: [`web-admin/README.md`](./web-admin/README.md)
