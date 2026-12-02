import AsyncStorage from '@react-native-async-storage/async-storage';

import { apiBaseUrl as envApiBaseUrl } from './env';

const STORAGE_KEY = 'pedidosya.apiBaseUrl';

let currentApiBaseUrl = envApiBaseUrl;

/**
 * Detecta URLs de red local (localhost, 127.0.0.1, 192.168.*, 10.*, 172.16-31.*).
 * Si quedaron guardadas en AsyncStorage de una sesión de desarrollo anterior,
 * con datos móviles son inalcanzables y harían que el login gire para siempre.
 */
export function isLocalNetworkUrl(value: string): boolean {
  const host = value
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .split(':')[0]
    .toLowerCase();

  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;

  return false;
}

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

/**
 * Carga una URL guardada manualmente; si no existe, usa EXPO_PUBLIC_API_URL.
 * Las IPs locales viejas (por ejemplo `192.168.*`) se descartan: el móvil con
 * datos no puede alcanzarlas y se quedaría esperando hasta el timeout.
 */
export async function loadStoredApiBaseUrl(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const normalized = normalizeApiBaseUrl(stored);

    if (stored && isLocalNetworkUrl(normalized)) {
      await AsyncStorage.removeItem(STORAGE_KEY);
      currentApiBaseUrl = envApiBaseUrl;
    } else {
      currentApiBaseUrl = normalized;
    }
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
