const fallbackSupabaseUrl = 'http://127.0.0.1:54321';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? fallbackSupabaseUrl;
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Backend Express desplegado en Render. */
export const PRODUCTION_API_BASE_URL = 'https://peddidos-ya.onrender.com';

/**
 * URL del API REST. `eas.json` inyecta `EXPO_PUBLIC_API_URL` en los perfiles
 * `preview` y `production`, pero dejamos el fallback hardcodeado para que un
 * build sin variables de entorno nunca quede apuntando a `undefined`.
 */
export const apiBaseUrl = (
  process.env.EXPO_PUBLIC_API_URL || PRODUCTION_API_BASE_URL
).replace(/\/+$/, '');

export const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? '';

/**
 * En Android `react-native-maps` usa el SDK de Google Maps y no puede
 * inicializarse sin una API key. Sin clave mostramos un mapa de respaldo en
 * lugar de montar el `MapView` nativo (que haría crashear la app).
 */
export const isGoogleMapsConfigured = googleMapsApiKey.length > 0;
