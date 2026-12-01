import AsyncStorage from '@react-native-async-storage/async-storage';

import { apiBaseUrl as envApiBaseUrl } from './env';

const STORAGE_KEY = 'pedidosya.apiBaseUrl';

let currentApiBaseUrl = envApiBaseUrl;

/**
 * Normaliza lo que escribe el usuario: acepta `host:4000`, agrega `http://` si
 * falta el esquema y elimina las barras finales.
 */
export function normalizeApiBaseUrl(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return envApiBaseUrl;

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  return withProtocol.replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  return currentApiBaseUrl;
}

/** Carga una URL guardada manualmente; si no existe, usa EXPO_PUBLIC_API_URL. */
export async function loadStoredApiBaseUrl(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    currentApiBaseUrl = normalizeApiBaseUrl(stored);
  } catch {
    currentApiBaseUrl = envApiBaseUrl;
  }

  return currentApiBaseUrl;
}

export async function saveStoredApiBaseUrl(value: string): Promise<string> {
  const normalized = normalizeApiBaseUrl(value);
  await AsyncStorage.setItem(STORAGE_KEY, normalized);
  currentApiBaseUrl = normalized;
  return normalized;
}

/** Vuelve a la URL configurada por EXPO_PUBLIC_API_URL. */
export async function resetStoredApiBaseUrl(): Promise<string> {
  await AsyncStorage.removeItem(STORAGE_KEY);
  currentApiBaseUrl = envApiBaseUrl;
  return currentApiBaseUrl;
}
