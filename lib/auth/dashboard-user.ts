import "server-only";

import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getDashboardUser(returnTo: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/masuk?returnTo=${encodeURIComponent(returnTo)}`);
  if (user.email_confirmed_at && user.email && await isAdminEmail(user.email)) redirect("/admin");
  return { supabase, user };
}
