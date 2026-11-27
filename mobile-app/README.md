# mobile-app

App Expo para **clientes** y **repartidores**. La interfaz se elige según el rol
del perfil (`profiles.role`); los roles `comercio` y `admin` se redirigen al
panel web.

## Stack

- Expo SDK 58 + Expo Router (rutas en `src/app`)
- NativeWind 4 / Tailwind 3
- Zustand (sesión y carrito)
- Supabase Auth + Realtime + Storage
- `react-native-maps` + `expo-location`

## Configuración

```bash
copy .env.example .env     # Windows
# editar EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run start
```

En un dispositivo físico, `EXPO_PUBLIC_SUPABASE_URL` debe apuntar a la IP LAN
de tu máquina (no `127.0.0.1`).

## Estructura

```
src/
├── app/
│   ├── (auth)/              login, register
│   ├── (app)/
│   │   ├── (client)/        tabs del cliente
│   │   ├── (driver)/        tabs del repartidor
│   │   ├── merchant/[id]    menú del comercio
│   │   └── order/[id]       seguimiento del pedido
│   └── _layout.tsx          providers + bootstrap de sesión
├── components/              UI, pedidos, mapas
├── hooks/                   useLocation, useCustomerOrders, useOrderTracking…
├── services/                Supabase (orders, merchants, drivers, storage)
├── stores/                  authStore, cartStore (Zustand)
└── lib/                     cliente Supabase y env
```

## Flujos implementados

- Registro/login con rol `cliente` o `repartidor`.
- Cliente: comercios cercanos (PostGIS), menú, carrito con cotización del
  envío, pago en efectivo con cálculo de cambio o QR con comprobante,
  seguimiento en vivo y cancelación.
- Repartidor: disponibilidad, pedidos `listo_para_recoger` cercanos, aceptar,
  mapa, envío de ubicación cada ~10 s y confirmación de entrega.

## Mapas

- iOS usa Apple Maps por defecto.
- Android usa Google Maps: configura `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` y
  reconstruye la app nativa (`npx expo run:android`).
- En web se muestra un placeholder (react-native-maps no soporta navegador).

## Comandos

```bash
npm run start        # Expo dev server
npm run typecheck    # tsc --noEmit
npm run doctor       # expo-doctor
```
