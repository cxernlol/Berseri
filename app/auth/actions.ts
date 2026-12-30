"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function getPostLoginDestination(email: string, returnTo: string) {
  if (!email) return returnTo;
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select("email")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return data ? "/admin" : returnTo;
}
