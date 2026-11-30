import { createClient } from "@supabase/supabase-js";

// Public (anon) client: respects RLS.
export const supabase = () =>
  createClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!
  );

// Server-only client: bypasses RLS. Never import from a client component.
export const supabaseAdmin = () =>
  createClient(process.env.SANDBOX_SUPABASE_URL!, process.env.SANDBOX_SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
