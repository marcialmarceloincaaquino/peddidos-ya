# web-admin

Panel web para **comercios** (pedidos, productos y configuración) y
**administradores** (repartidores, comercios y métricas globales).

## Stack

- Next.js 16 (App Router, Turbopack)
- React 19 + Tailwind CSS 4
- API REST propia en Express + PostgreSQL/PostGIS (`/backend`)
- Sesión por cookie httpOnly gestionada con Server Actions

> Next 16 renombró `middleware.ts` a **`proxy.ts`**. El guard optimista de rutas
> vive en `src/proxy.ts`.

## Configuración

```bash
copy .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev
```

El panel web corre en http://localhost:3000 y el backend en
http://localhost:4000 (`npm run dev:backend` en la raíz del monorepo).

En producción (Vercel) definí `API_URL` con la URL pública del backend
(por ejemplo `https://peddidos-ya.vercel.app`). Esta variable solo existe en el
servidor y tiene prioridad sobre `NEXT_PUBLIC_API_URL`, que se inlinea en el
bundle en tiempo de build. Si ninguna está definida —o apuntan a `localhost` en
producción— el panel usa `https://peddidos-ya.vercel.app` por defecto. Los
errores de login muestran el detalle técnico (`Error: ...`, status HTTP y cuerpo
de la respuesta) para diagnosticar fallos de red o de configuración.

Ingresá con `comercio@demo.local` / `demo1234` (ver
`backend/database/seed.sql`).

## Estructura

```
src/
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/       métricas
│   │   ├── orders/          lista + detalle + acciones de estado
│   │   ├── products/        CRUD de productos
│   │   ├── settings/        datos, envío y QR del comercio
│   │   ├── drivers/         (admin) repartidores
│   │   └── merchants/       (admin) comercios
│   ├── login/               autenticación (Server Actions)
│   └── no-access/           cuentas sin permisos
├── components/              UI, tablas, formularios
├── lib/api.ts               cliente fetch al backend Express
├── lib/auth/staff.ts        guard de rol comercio/admin
└── proxy.ts                 protección de rutas
```

## Seguridad

- La cookie `pedidosya_staff` es httpOnly y se escribe solo en Server Actions.
- Cada Server Action valida el rol con `requireStaff`.
- El backend Express es la única fuente de datos: pedidos, productos, comercios
  y QR se consultan/actualizan por REST.
- El backend todavía no emite JWT; la cookie guarda el usuario de desarrollo.
  Para producción conviene firmar la cookie o migrar a tokens.

## Comandos

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
```
