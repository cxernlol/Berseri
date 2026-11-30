import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  return createClient(
    process.env.SANDBOX_SUPABASE_URL!,
    process.env.SANDBOX_SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  );
}
