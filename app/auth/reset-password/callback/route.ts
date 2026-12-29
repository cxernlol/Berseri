import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const code = request.nextUrl.searchParams.get("code");
  const destination = new URL("/reset-password", request.url);
  const failure = new URL("/reset-password?error=auth", request.url);
  const redirect = (url: URL) => {
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };
  if (tokenHash && type !== "recovery") return redirect(failure);
  if (!tokenHash && !code) return redirect(failure);

  const supabase = await createSupabaseServerClient();
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
    : await supabase.auth.exchangeCodeForSession(code!);
  if (error) return redirect(failure);

  return redirect(destination);
}
