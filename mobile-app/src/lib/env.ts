const fallbackSupabaseUrl = 'http://127.0.0.1:54321';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? fallbackSupabaseUrl;
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// API REST propia (backend Express). En Android Emulator usa 10.0.2.2 y en un
// dispositivo físico la IP LAN de tu máquina.
export const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? 'http://127.0.0.1:4000';

export const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
