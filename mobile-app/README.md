# mobile-app

App Expo para **clientes** y **repartidores**. La interfaz se elige según el rol
del usuario devuelto por el API (`cliente` / `repartidor`); los roles `comercio`
y `admin` se redirigen al panel web.

## Stack

- Expo SDK 58 + Expo Router (rutas en `src/app`)
- NativeWind 4 / Tailwind 3
- Zustand (sesión y carrito)
- Cliente REST propio (`src/lib/api.ts`) contra el backend Express
- `react-native-maps` + `expo-location` (heredado, para fases posteriores)

## Configuración

```bash
copy .env.example .env     # Windows
# editar EXPO_PUBLIC_API_URL
npm install
npm run start
```

- Web / simulador iOS: `EXPO_PUBLIC_API_URL=http://127.0.0.1:4000`
- Android Emulator: `http://10.0.2.2:4000`
- Dispositivo físico: `http://<IP-LAN-de-tu-máquina>:4000`

El backend debe estar corriendo con `npm run dev:backend` y la base creada con
`backend/database/schema.sql` + `seed.sql`.

## Estructura

```
src/
├── app/
│   ├── (auth)/                 role-select, login, register
│   ├── (app)/
│   │   ├── (client)/           tabs del cliente
│   │   ├── (driver)/           tabs del repartidor
│   │   └── merchant/[id]       menú del comercio
│   └── index.tsx               redirección por rol
├── components/                 UI, pedidos, mapas
├── hooks/                      useLocation y hooks heredados
├── services/
│   ├── api/                    auth, stores, orders (REST)
│   └── *.ts                    módulos Supabase heredados
├── stores/                     authStore, cartStore (Zustand)
└── lib/                        api.ts, env.ts
```

## Flujos implementados (Fase 2)

- Selector rápido de rol con usuarios demo (`cliente@demo.local` /
  `repartidor@demo.local`, contraseña `demo1234`).
- Cliente: lista de comercios (`GET /api/stores`), menú
  (`GET /api/stores/:id/products`), carrito con Zustand y confirmación del
  pedido (`POST /api/orders`) con pago en **efectivo** (monto y cambio) o **QR**.
- Cliente: lista de sus pedidos y acción de demo “Simular local: pedido listo”
  para poder probar el flujo del repartidor.
- Repartidor: pedidos `listo_para_recoger` / `en_camino`; puede tomar el pedido
  (`en_camino` con su `driver_id`) y marcarlo `entregado`
  (`PATCH /api/orders/:id/status`).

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
