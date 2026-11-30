"use server";

import { redirect } from "next/navigation";

import { clearStaffSession } from "@/lib/auth/session";

export async function logout() {
  await clearStaffSession();
  redirect("/login");
}
