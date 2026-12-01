/**
 * Cliente REST mínimo para el backend Express local.
 * Funciona tanto en Server Components / Server Actions como en el navegador.
 */

/** Backend REST desplegado. Se usa cuando no hay URL configurada o es local en producción. */
const PRODUCTION_API_URL = "https://peddidos-ya.vercel.app";

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0"]);

function isLocalUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.replace(/^\[|\]$/g, "");
    return LOCAL_HOSTNAMES.has(hostname) || hostname.endsWith(".localhost");
  } catch {
    // URLs sin esquema: comprobación por texto, igual que en el backend.
    return url.includes("localhost") || url.includes("127.0.0.1");
  }
}

/**
 * Resuelve la URL del backend.
 *
 * `NEXT_PUBLIC_API_URL` se inlinea en tiempo de build, así que en Vercel puede
 * quedar con el valor de desarrollo (`http://localhost:4000`) o sin definir, y
 * el fetch del Server Action falla dentro de la función serverless. `API_URL`
 * (sin prefijo público) permite configurar la URL real solo en el servidor.
 */
function resolveApiBaseUrl(): string {
  const configured = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "").trim();
  const isProduction = process.env.NODE_ENV === "production";

  let url = configured || (isProduction ? PRODUCTION_API_URL : "http://localhost:4000");

  if (isProduction && isLocalUrl(url)) {
    console.warn(
      `[web-admin] API_URL/NEXT_PUBLIC_API_URL apunta a ${url} en producción; se usará ${PRODUCTION_API_URL}.`,
    );
    url = PRODUCTION_API_URL;
  }

  /** Sin barras finales: `https://api.example.com/` y `https://api.example.com///` son iguales. */
  return url.replace(/\/+$/, "");
}

export const apiBaseUrl = resolveApiBaseUrl();

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export interface ApiErrorPayload {
  error?: { message?: string; details?: unknown } | string;
  message?: string;
}

/** Resultado crudo de una llamada: permite revisar `ok`/`status` sin lanzar. */
export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

/** Une la base y la ruta evitando barras duplicadas (`base/` + `/path`). */
function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}${normalizedPath}`;
}

/** Extrae `error.message`, `error` (string) o `message` de una respuesta del API. */
export function apiErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const body = payload as ApiErrorPayload;
    if (typeof body.error === "string" && body.error) return body.error;
    if (body.error && typeof body.error === "object" && body.error.message) {
      return body.error.message;
    }
    if (typeof body.message === "string" && body.message) return body.message;
  }
  return fallback;
}

/** Recorta un cuerpo grande (HTML de un proxy, una página de error, etc.). */
function snippet(value: string, max = 180): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

/**
 * Mensaje técnico de una respuesta fallida. Si el cuerpo no trae
 * `error`/`message` (por ejemplo HTML de un 404 de Next), incluye el status y
 * el inicio del cuerpo para poder diagnosticar en producción.
 */
export function describeApiFailure(status: number, payload: unknown, fallback: string): string {
  const message = apiErrorMessage(payload, "");
  if (message) return message;

  if (typeof payload === "string" && payload.trim()) {
    return `${fallback} (HTTP ${status}: ${snippet(payload)})`;
  }

  return `${fallback} (HTTP ${status})`;
}

function readErrorDetails(payload: unknown): unknown {
  if (payload && typeof payload === "object") {
    const body = payload as ApiErrorPayload;
    if (body.error && typeof body.error === "object") return body.error.details;
  }
  return undefined;
}

async function send(path: string, init: RequestInit = {}): Promise<ApiResult<unknown>> {
  let response: Response;

  try {
    response = await fetch(buildUrl(path), {
      cache: "no-store",
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch (err) {
    // El detalle real (DNS, TLS, ECONNREFUSED, timeout…) es clave en producción.
    const detail = err instanceof Error ? err.message : String(err);
    throw new ApiError(
      0,
      `No se pudo conectar con el servidor (${apiBaseUrl}): ${detail}. ¿Está corriendo "npm run dev:backend"?`,
    );
  }

  if (response.status === 204) {
    return { ok: response.ok, status: response.status, data: null };
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      // Respuesta no JSON (HTML de error, proxy, etc.): se conserva como texto.
      payload = text;
    }
  }

  return { ok: response.ok, status: response.status, data: payload };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { ok, status, data } = await send(path, init);

  if (!ok) {
    throw new ApiError(
      status,
      describeApiFailure(status, data, "La solicitud falló"),
      readErrorDetails(data),
    );
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  /** Igual que `post`, pero devuelve `{ ok, status, data }` en vez de lanzar. */
  postResult: <T>(path: string, body: unknown) =>
    send(path, { method: "POST", body: JSON.stringify(body) }) as Promise<ApiResult<T>>,
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T = void>(path: string) => request<T>(path, { method: "DELETE" }),
};

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

  return query ? `?${query}` : "";
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado.";
}
