import type { ApiUser } from "@pedidos-ya/shared";
import { cookies } from "next/headers";

import { STAFF_COOKIE_NAME } from "./cookie";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

/**
 * Sesión local del panel. El backend Express no emite JWT todavía, así que la
 * cookie guarda el usuario devuelto por `/api/auth/login`. Es suficiente para
 * desarrollo; para producción habría que firmar la cookie o migrar a JWT.
 */
export async function readStaffSession(): Promise<ApiUser | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(STAFF_COOKIE_NAME)?.value;

  if (!value) return null;

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as ApiUser;
    if (!parsed || typeof parsed.id !== "string" || typeof parsed.role !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function writeStaffSession(user: ApiUser): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(STAFF_COOKIE_NAME, encodeURIComponent(JSON.stringify(user)), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearStaffSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(STAFF_COOKIE_NAME);
}
