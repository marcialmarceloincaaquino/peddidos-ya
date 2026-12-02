import { apiBaseUrl, PRODUCTION_API_BASE_URL } from './env';

export { PRODUCTION_API_BASE_URL };

/**
 * URL del API en uso. Viene de `EXPO_PUBLIC_API_URL` (inyectada por EAS) con
 * fallback al backend público de producción.
 */
export function getApiBaseUrl(): string {
  return apiBaseUrl;
}

/**
 * Se mantiene por compatibilidad con el arranque de la app: la URL ya está
 * resuelta al importar el módulo, así que no hay nada asíncrono que cargar.
 */
export async function loadStoredApiBaseUrl(): Promise<string> {
  return apiBaseUrl;
}
