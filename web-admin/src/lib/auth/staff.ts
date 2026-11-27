import type { Database, ProfileRow } from "@pedidos-ya/shared";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export interface StaffContext {
  supabase: SupabaseClient<Database>;
  user: User;
  profile: ProfileRow;
  merchantId: string | null;
  isAdmin: boolean;
}

/**
 * Verifica que el usuario sea `comercio` o `admin`.
 * Devuelve el cliente Supabase, el perfil y el comercio gestionado (si aplica).
 */
export async function requireStaff(): Promise<StaffContext> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || (profile.role !== "comercio" && profile.role !== "admin")) {
    redirect("/no-access");
  }

  let merchantId: string | null = null;

  if (profile.role === "comercio") {
    const { data: merchant } = await supabase
      .from("merchants")
      .select("id")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    merchantId = merchant?.id ?? null;
  }

  return {
    supabase,
    user,
    profile,
    merchantId,
    isAdmin: profile.role === "admin",
  };
}
