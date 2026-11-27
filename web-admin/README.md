# web-admin

Panel web para **comercios** (pedidos, productos y configuración) y
**administradores** (repartidores, comercios y métricas globales).

## Stack

- Next.js 16 (App Router, Turbopack)
- React 19 + Tailwind CSS 4
- `@supabase/ssr` (sesión por cookies) + RLS de PostgreSQL

> Next 16 renombró `middleware.ts` a **`proxy.ts`**. La sesión se refresca en
> `src/proxy.ts`.

## Configuración

```bash
copy .env.example .env.local
# completar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

Abrí http://localhost:3000 e ingresá con `comercio@pedidosya.local` /
`admin@pedidosya.local` (contraseña `Demo1234!`).

## Estructura

```
src/
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/       métricas
│   │   ├── orders/          lista + detalle + acciones de estado
│   │   ├── products/        CRUD de productos y categorías
│   │   ├── settings/        datos y radio de entrega del comercio
│   │   ├── drivers/         (admin) verificación de repartidores
│   │   └── merchants/       (admin) estado de comercios
│   ├── login/               autenticación (Server Actions)
│   └── no-access/           cuentas sin permisos
├── components/              UI, tablas, formularios
├── lib/auth/staff.ts        guard de rol comercio/admin
├── lib/supabase/            clientes SSR/browser
└── proxy.ts                 refresco de sesión + rutas protegidas
```

## Seguridad

- La sesión viaja en cookies httpOnly gestionadas por `@supabase/ssr`.
- Cada Server Action vuelve a validar el rol (`requireStaff`).
- Las operaciones sensibles (aceptar, marcar listo, cancelar, confirmar pago)
  llaman a RPC con `security definer`; RLS y los triggers de PostgreSQL son la
  última línea de defensa.
- `SUPABASE_SERVICE_ROLE_KEY` no se usa en el cliente. Si necesitás generar
  URLs firmadas de comprobantes QR, hacelo en un Route Handler del servidor.

## Comandos

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
```
