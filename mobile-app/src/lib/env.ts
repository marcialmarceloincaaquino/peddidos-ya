const fallbackSupabaseUrl = 'http://127.0.0.1:54321';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? fallbackSupabaseUrl;
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// API REST propia (backend Express desplegado en Render). El fallback apunta
// siempre al backend público para que el móvil funcione con datos celulares;
// para desarrollo local sobreescribí EXPO_PUBLIC_API_URL en `.env`.
export const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? 'https://peddidos-ya.onrender.com';

export const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
