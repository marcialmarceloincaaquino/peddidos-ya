const fallbackUrl = 'http://127.0.0.1:54321';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? fallbackUrl;
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
  console.warn(
    '[Pedidos Ya] Faltan EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Copia mobile-app/.env.example a mobile-app/.env y reinicia Metro.',
  );
}

export const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
