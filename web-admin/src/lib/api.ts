/**
 * Cliente REST mínimo para el backend Express local.
 * Funciona tanto en Server Components / Server Actions como en el navegador.
 */

const rawBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").trim();

/** Sin barras finales: `https://api.example.com/` y `https://api.example.com///` son iguales. */
export const apiBaseUrl = rawBaseUrl.replace(/\/+$/, "");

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
  } catch {
    throw new ApiError(
      0,
      `No se pudo conectar con el servidor (${apiBaseUrl}). ¿Está corriendo "npm run dev:backend"?`,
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
      apiErrorMessage(data, `La solicitud falló (${status}).`),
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
