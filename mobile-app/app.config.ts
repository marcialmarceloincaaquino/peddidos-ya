import type { ConfigContext, ExpoConfig } from 'expo/config';

const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? '';

/**
 * Configuración estática en `app.json`; acá solo se inyectan los secretos de
 * Google Maps y Supabase que no deben quedar versionados.
 *
 * Si no hay clave de Google Maps no escribimos ninguna entrada vacía: un
 * `com.google.android.geo.API_KEY` vacío hace fallar a `react-native-maps` en
 * Android. En ese caso la app usa el mapa de respaldo (ver `components/maps`).
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Peddidos Llallagua - Norte Potosí',
  slug: config.slug ?? 'pedidos-ya-llallagua',
  ios: googleMapsApiKey
    ? {
        ...config.ios,
        config: { ...config.ios?.config, googleMapsApiKey },
      }
    : config.ios,
  android: googleMapsApiKey
    ? {
        ...config.android,
        config: {
          ...config.android?.config,
          googleMaps: {
            apiKey: googleMapsApiKey,
          },
        },
      }
    : config.android,
  extra: {
    ...config.extra,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
});
