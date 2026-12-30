import "server-only";
import { cache } from "react";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getAdminContext = cache(async () => {
  const session = await createSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user?.email_confirmed_at || !user.email || !(await isAdminEmail(user.email))) {
    throw new Error("Sesi admin tidak valid.");
  }
  return { db: createSupabaseAdminClient(), email: user.email.trim().toLowerCase() };
});

export const getAdminDb = cache(async () => (await getAdminContext()).db);
