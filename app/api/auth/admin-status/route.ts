import { NextResponse, connection } from "next/server";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  await connection();
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user?.email_confirmed_at || !user.email) return NextResponse.json({ isAdmin: false });
    return NextResponse.json({ isAdmin: await isAdminEmail(user.email) });
  } catch (error) {
    console.error("Admin status check failed", error);
    return NextResponse.json({ error: "Admin status unavailable" }, { status: 500 });
  }
}
