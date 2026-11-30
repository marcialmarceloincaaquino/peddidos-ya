import { NextResponse, type NextRequest } from "next/server";

import { STAFF_COOKIE_NAME } from "@/lib/auth/cookie";

/**
 * Next.js 16 renombró `middleware` a `proxy`.
 * Hace una comprobación optimista de la cookie de sesión y protege las rutas
 * privadas. La validación real del rol ocurre en `requireStaff`.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(STAFF_COOKIE_NAME)?.value);

  const isLogin = pathname === "/login";
  const isPublicAsset =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/api/health");

  if (!isPublicAsset && !isLogin && pathname !== "/" && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
