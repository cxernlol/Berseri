import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!
  );
}
