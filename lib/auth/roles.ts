import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function isAdminEmail(email: string) {
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select("email")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}
