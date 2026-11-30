import { redirect } from "next/navigation";

import { readStaffSession } from "@/lib/auth/session";

export default async function HomePage() {
  const user = await readStaffSession();

  redirect(user ? "/dashboard" : "/login");
}
