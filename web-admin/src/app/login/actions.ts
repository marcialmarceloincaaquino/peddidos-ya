"use server";

import type { LoginResult } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { ApiError, api, apiErrorMessage } from "@/lib/api";
import type { FormState } from "@/lib/form-state";
import { writeStaffSession } from "@/lib/auth/session";

const LOGIN_ERROR = "Credenciales inválidas o error del servidor";

/** Respuesta de login tal como llega del backend (usuario + posibles errores). */
type LoginPayload = Partial<LoginResult> & {
  error?: { message?: string } | string;
  message?: string;
};

export async function login(_previous: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Ingresá tu email y contraseña." };
  }

  try {
    // `/api/auth/login` es la ruta exacta del backend (`app.use('/api/auth')` + `/login`).
    const { ok, data } = await api.postResult<LoginPayload>("/api/auth/login", {
      email,
      password,
    });

    const user = data?.user;

    // Nunca leer `user.role` sin validar: el backend puede devolver un error o
    // una respuesta no JSON (proxy, HTML, etc.) que antes rompía con un TypeError.
    if (!ok || !user || typeof user.role !== "string") {
      return { error: apiErrorMessage(data, LOGIN_ERROR) };
    }

    if (user.role !== "comercio" && user.role !== "admin") {
      return { error: "Tu cuenta no tiene acceso a este panel." };
    }

    await writeStaffSession(user);
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message || LOGIN_ERROR };
    }
    return { error: apiErrorMessage(error, LOGIN_ERROR) };
  }

  redirect("/dashboard");
}
