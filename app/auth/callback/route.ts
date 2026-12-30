import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth/roles";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  let destination = next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : "/dashboard";
  const isPasswordReset = destination === "/reset-password";
  if (!code) return NextResponse.redirect(new URL(isPasswordReset ? "/reset-password?error=auth" : "/masuk?error=auth", request.url));

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL(isPasswordReset ? "/reset-password?error=auth" : "/masuk?error=auth", request.url));

  if (!isPasswordReset) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const provider = user.app_metadata.provider === "google" ? "google" : "email";
      const { error: loginError } = await supabase.from("user_logins").insert({
        user_id: user.id,
        provider,
      });
      if (loginError) console.error("Failed to record login history");
      if (await isAdminEmail(user.email ?? "") && (destination === "/dashboard" || destination.startsWith("/dashboard/"))) {
        destination = "/admin";
      }
    }
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
