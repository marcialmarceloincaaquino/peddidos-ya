# AGENTS.md - Contexto y Reglas del Proyecto (App Delivery)

## 1. Descripción del Proyecto
Plataforma móvil y web de entregas a domicilio (estilo PedidosYa) diseñada para operar inicialmente a nivel local. El sistema conecta a tres actores principales: **Clientes**, **Comercios/Restaurantes** y **Repartidores (Drivers)**.

## 2. Arquitectura y Estructura de Carpetas
Este repositorio es un monorepo organizado de la siguiente manera:
- `/backend`: API REST/Tiempo Real, esquema de base de datos, migraciones SQL y lógica de negocio.
- `/mobile-app`: Aplicación móvil multiplataforma (iOS/Android) que cambia su interfaz dinámicamente según el rol del usuario (`cliente` o `repartidor`).
- `/web-admin`: Panel web para que los comercios gestionen sus productos y pedidos, y para la administración general.
- `/packages/shared`: Tipos, constantes y reglas de dominio compartidas entre backend y frontends (contrato único de TypeScript).

## 3. Stack Tecnológico Estricto
Utiliza siempre estas tecnologías y evita introducir librerías innecesarias sin consultar:
- **Lenguaje Principal:** TypeScript (modo estricto activado en todos los proyectos).
- **Base de Datos:** PostgreSQL con la extensión `PostGIS` para cálculos geoespaciales (distancias y radios de entrega).
- **Backend / BaaS:** Supabase (Auth, Database, Realtime) o Node.js + Express/NestJS con Prisma ORM.
- **App Móvil (`/mobile-app`):** React Native con **Expo** (Expo Router para navegación), **NativeWind** (Tailwind CSS) para estilos y **Zustand** para estado global (carrito, sesión).
- **Mapas:** `react-native-maps` con integración de Google Maps API.
- **Panel Web (`/web-admin`):** React / Next.js con Tailwind CSS.

## 4. Reglas de Negocio y Flujo de Datos
- **Roles de Usuario:** `admin`, `comercio`, `repartidor`, `cliente`.
- **Ciclo de Vida del Pedido (Estados estrictos):**
  1. `pendiente`: El cliente creó el pedido y espera confirmación del local.
  2. `aceptado`: El comercio aceptó el pedido y comienza a prepararlo.
  3. `listo_para_recoger`: El pedido está empacado; el sistema notifica a repartidores cercanos.
  4. `en_camino`: Un repartidor aceptó y recogió el pedido y va hacia el cliente.
  5. `entregado`: Pedido finalizado con éxito.
  6. `cancelado`: Pedido anulado (requiere motivo).
- **Métodos de Pago:** Priorizar `efectivo` (contra entrega, registrando con cuánto billete pagará el cliente para calcular el cambio) y `qr` (transferencia QR local con subida de comprobante).
- **Geolocalización:** Todas las ubicaciones (comercios, direcciones de clientes y posición en vivo del repartidor) deben almacenarse con latitud y longitud (`GEOGRAPHY(Point, 4326)` en PostGIS).

## 5. Estándares de Código y Flujo para OpenCode
- **Modularidad:** Divide la lógica en componentes pequeños, hooks personalizados (`useOrders`, `useLocation`) y servicios aislados para llamadas a la API.
- **Idioma:** Todo el código (variables, funciones, tablas, columnas) debe escribirse en **inglés** o **español consistente** (preferiblemente nombres de tablas y código en inglés, textos de interfaz en español).
- **Seguridad:** Nunca escribas claves API, tokens o credenciales directamente en el código; usa siempre variables de entorno (`.env`).
- **Validación:** Antes de crear o modificar múltiples archivos, presenta un breve plan de acción y verifica que los tipos de TypeScript entre el backend y el frontend coincidan.

---

## 6. Estado de la Implementación (decisiones tomadas)

- **Backend elegido (Fase 2):** Node.js + Express + TypeScript en `/backend`, con PostgreSQL/PostGIS mediante `pg`. Expone `/api/auth/login`, `/api/stores`, `/api/stores/:id/products` y `/api/orders` (crear, listar y cambiar estado). El servidor lee `DATABASE_URL` del `.env` raíz.
- **Esquema activo:** `backend/database/schema.sql` + `backend/database/seed.sql` (tablas `users`, `stores`, `products`, `orders`, `order_items`, `driver_profiles`). El directorio `backend/supabase/` queda como alternativa/legado y no lo usa el API.
- **Contrato de tipos:** `@pedidos-ya/shared` (`packages/shared`) es la única fuente de verdad para roles, estados, métodos de pago, modelos de fila y los DTOs REST (`types/rest.ts`). El tipo `Database` (compatible con `supabase-js`) también vive ahí.
- **Nombres:** Tablas/columnas/funciones en inglés (`orders`, `store_id`, `delivery_fee`); valores de enum del dominio en español (`pendiente`, `en_camino`, `efectivo`, `qr`); textos de UI en español.
- **Geolocalización:** Se guarda `geography(Point,4326)` como fuente de verdad geoespacial; el API escribe con `st_setsrid(st_makepoint(lng, lat), 4326)` y devuelve `latitude`/`longitude` calculadas con `st_y`/`st_x`.
- **Estados:** El API valida las transiciones con `ALLOWED_TRANSITIONS` de `@pedidos-ya/shared`; la base mantiene sus `check` constraints (efectivo exige monto, cancelar exige motivo, `en_camino` exige repartidor).
- **App móvil:** Expo Router con rutas agrupadas por rol (`(client)` / `(driver)`), NativeWind 4 (Tailwind 3), Zustand y un cliente REST propio (`src/lib/api.ts`). El login rápido de desarrollo usa `cliente@demo.local` / `repartidor@demo.local` (contraseña `demo1234`). Los roles `comercio` y `admin` se redirigen al panel web.
- **Panel web:** Next.js 16 (App Router) + Tailwind 4 + `@supabase/ssr`. La sesión se refresca en `src/proxy.ts` (nuevo nombre de `middleware` en Next 16).

### Fase 3 · Regionalización a Llallagua (Bolivia)

- **Ciudad base:** Llallagua, Provincia Bustillo, Potosí. Centro de mapas `-18.4233, -66.5856`.
- **Moneda:** Bolivianos (`BOB`) con formato `Bs. 15`; locale `es-BO` en toda la app.
- **Zonas de referencia:** `LALLAGUA_ZONES` en `packages/shared/src/domain/lallagua.ts` (Zona Central, Plaza del Minero, Siglo XX, Catavi, El Kenko, Terminal).
- **Pedidos:** `orders.delivery_zone` y `orders.delivery_reference` guardan zona y referencia visual; el cliente fija el pin exacto en el mapa.
- **Mapas:** `react-native-maps` centrado en Llallagua, con `LocationPicker` para el cliente y `OrderMap` para comercio/cliente/repartidor.
- **Panel web:** pedidos en tiempo real con Supabase Realtime, acciones rápidas de estado y subida del QR bancario del comercio a Storage (`merchant-qr`).

### Comandos útiles

```bash
npm install                # instala todo el monorepo
npm run dev:backend        # API Express (http://localhost:4000)
psql "$DATABASE_URL" -f backend/database/schema.sql   # crea el esquema activo
psql "$DATABASE_URL" -f backend/database/seed.sql     # datos demo
npm run dev:web            # panel web (http://localhost:3000)
npm run dev:mobile         # Expo
npm run typecheck          # TypeScript en todos los workspaces
# Alternativa Supabase local (legado)
npm run db:start           # Supabase local (requiere Docker)
npm run db:reset           # aplica migraciones + seed
npm run db:types           # regenera tipos desde la base local
```
