"use server";

import type { ApiUser, LoginResult } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { api, describeApiFailure } from "@/lib/api";
import type { FormState } from "@/lib/form-state";
import { writeStaffSession } from "@/lib/auth/session";

const LOGIN_ERROR = "Credenciales inválidas o error del servidor";

/** Respuesta de login tal como llega del backend (usuario + posibles errores). */
type LoginPayload = Partial<LoginResult> & {
  data?: Partial<LoginResult> | Partial<ApiUser>;
  error?: { message?: string } | string;
  message?: string;
};

/**
 * El backend puede responder `{ user }`, `{ data: { user } }`, `{ data: user }`
 * o el usuario directamente en la raíz. Se acepta cualquiera de las formas y
 * se valida que sea un usuario utilizable antes de guardar la sesión.
 */
function extractUser(payload: LoginPayload | null | undefined): ApiUser | null {
  if (!payload || typeof payload !== "object") return null;

  const nested = payload.data;
  const nestedUser =
    nested && typeof nested === "object" && "user" in nested
      ? (nested as Partial<LoginResult>).user
      : (nested as Partial<ApiUser> | undefined);

  const candidate = payload.user ?? nestedUser ?? payload;
  const user = candidate as Partial<ApiUser> | null | undefined;

  if (!user || typeof user !== "object") return null;
  if (typeof user.id !== "string" || typeof user.role !== "string") return null;

  return user as ApiUser;
}

export async function login(_previous: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Ingresá tu email y contraseña." };
  }

  try {
    // `/api/auth/login` es la ruta exacta del backend (`app.use('/api/auth')` + `/login`).
    const { ok, status, data } = await api.postResult<LoginPayload>("/api/auth/login", {
      email,
      password,
    });

    const user = extractUser(data);

    // Nunca leer `user.role` sin validar: el backend puede devolver un error o
    // una respuesta no JSON (proxy, HTML, etc.) que antes rompía con un TypeError.
    if (!ok || !user) {
      return { error: describeApiFailure(status, data, LOGIN_ERROR) };
    }

    if (user.role !== "comercio" && user.role !== "admin") {
      return { error: "Tu cuenta no tiene acceso a este panel." };
    }

    await writeStaffSession(user);
  } catch (error) {
    // Se devuelve el mensaje técnico real (`Error: ...`) para diagnosticar en
    // producción: URL del API, TLS/DNS, cookie, etc.
    const detail =
      error instanceof Error ? error.message : String(error ?? "");

    console.error("[web-admin] Error en login:", error);

    return { error: `Error: ${detail || LOGIN_ERROR}` };
  }

  // `/` es el tablero principal: la página raíz reenvía a `/dashboard`
  // una vez que la cookie de sesión está guardada.
  redirect("/");
}
