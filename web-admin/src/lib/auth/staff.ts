import type { ApiUser, StoreSummary } from "@pedidos-ya/shared";
import { redirect } from "next/navigation";

import { api, buildQuery, errorMessage } from "@/lib/api";

import { readStaffSession } from "./session";

export interface StaffContext {
  user: ApiUser;
  profile: ApiUser;
  merchant: StoreSummary | null;
  merchantId: string | null;
  isAdmin: boolean;
}

/**
 * Verifica que la sesión pertenezca a `comercio` o `admin`.
 * El comercio gestionado se resuelve con `GET /api/stores?owner_id=...`.
 */
export async function requireStaff(): Promise<StaffContext> {
  const user = await readStaffSession();

  if (!user) redirect("/login");

  if (user.role !== "comercio" && user.role !== "admin") {
    redirect("/no-access");
  }

  let merchant: StoreSummary | null = null;

  if (user.role === "comercio") {
    try {
      const stores = await api.get<StoreSummary[]>(
        `/api/stores${buildQuery({ owner_id: user.id, include_closed: 1 })}`,
      );
      merchant = stores[0] ?? null;
    } catch (error) {
      console.error("[web-admin] No se pudo cargar el comercio:", errorMessage(error));
    }
  }

  return {
    user,
    profile: user,
    merchant,
    merchantId: merchant?.id ?? null,
    isAdmin: user.role === "admin",
  };
}
