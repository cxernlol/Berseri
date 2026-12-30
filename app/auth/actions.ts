"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getPostLoginDestination(returnTo: string) {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user?.email_confirmed_at || !user.email) return returnTo;
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select("email")
    .eq("email", user.email.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return data ? "/admin" : returnTo;
}
