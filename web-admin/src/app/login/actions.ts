"use server";

import type { LoginResult } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { ApiError, api, errorMessage } from "@/lib/api";
import type { FormState } from "@/lib/form-state";
import { writeStaffSession } from "@/lib/auth/session";

export async function login(_previous: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Ingresá tu email y contraseña." };
  }

  try {
    const { user } = await api.post<LoginResult>("/api/auth/login", { email, password });

    if (user.role !== "comercio" && user.role !== "admin") {
      return { error: "Tu cuenta no tiene acceso a este panel." };
    }

    await writeStaffSession(user);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { error: "Email o contraseña incorrectos." };
    }
    return { error: errorMessage(error) };
  }

  redirect("/dashboard");
}
