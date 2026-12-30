"use server";

import { isAdminEmail } from "@/lib/auth/roles";

export async function getPostLoginDestination(email: string, returnTo: string) {
  if (!email) return returnTo;
  return await isAdminEmail(email) ? "/admin" : returnTo;
}
