import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Database } from '@pedidos-ya/shared';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { supabaseAnonKey, supabaseUrl } from './env';

// La app funciona contra el backend Express local. Supabase queda como
// integración opcional: si no hay credenciales usamos placeholders para que
// `createClient` no lance un error al importar el módulo. Las llamadas que
// todavía usan Supabase fallarán con un error de red, no al arrancar la app.
const placeholderSupabaseUrl = 'http://127.0.0.1:54321';
const placeholderSupabaseKey = 'public-anon-key-placeholder';

export const isSupabaseConfigured = Boolean(
  process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
);

const resolvedSupabaseUrl = isSupabaseConfigured ? supabaseUrl : placeholderSupabaseUrl;
const resolvedSupabaseKey = isSupabaseConfigured ? supabaseAnonKey : placeholderSupabaseKey;

export const supabase = createClient<Database>(resolvedSupabaseUrl, resolvedSupabaseKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: isSupabaseConfigured,
    persistSession: isSupabaseConfigured,
    detectSessionInUrl: false,
  },
});

// Supabase recomienda pausar el refresco del token en segundo plano.
if (Platform.OS !== 'web' && isSupabaseConfigured) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
