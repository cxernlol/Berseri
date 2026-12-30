"use client";

import { IconSwap } from "@/components/ui/IconSwap";

import { useEffect, useState, type FormEvent } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getPostLoginDestination } from "@/app/auth/actions";

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-pastel-bg" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedReturnTo = searchParams.get("returnTo");
  const returnTo = requestedReturnTo?.startsWith("/") && !requestedReturnTo.startsWith("//") && !requestedReturnTo.includes("\\")
    ? requestedReturnTo
    : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = window.setTimeout(() => setResetCooldown((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldown]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setError("Email atau kata sandi tidak valid.");
    void supabase.from("user_logins").insert({
      user_id: data.user.id,
      provider: "email",
    }).then(({ error }) => {
      if (error) console.error("Failed to record login history");
    });
    let destination = returnTo;
    try {
      destination = await getPostLoginDestination(data.user.email ?? "", returnTo);
    } catch {
      destination = returnTo;
    }
    setPending(false);
    router.replace(destination);
  }

  async function signInWithGoogle() {
    setError("");
    const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}` },
    });
    if (error) setError(error.message);
  }

  async function resetPassword() {
    setError("");
    setMessage("");
    if (!email) return setError("Masukkan email untuk menerima tautan reset kata sandi.");
    if (resetCooldown > 0) return;
    setPending(true);
    const { error } = await createSupabaseBrowserClient().auth.resetPasswordForEmail(email, {
      redirectTo: new URL("/auth/reset-password/callback", window.location.origin).toString(),
    });
    setPending(false);
    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("rate limit") || message.includes("email rate limit")) {
        setResetCooldown(60);
        return setError("Terlalu banyak permintaan reset dalam waktu singkat. Tunggu sebentar sebelum mencoba lagi.");
      }
      return setError("Tautan reset gagal dikirim. Periksa alamat email atau coba lagi nanti.");
    }
    setResetCooldown(60);
    setMessage("Jika email terdaftar, tautan reset kata sandi akan segera dikirim.");
  }

  return (
    <div className="min-h-screen bg-pastel-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-plum-800 hover:text-plum-600 transition-colors">
          <ArrowLeft className="w-4 h-4" /><span>Kembali</span>
        </Link>
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-plum-100 shadow-md space-y-6">
          <div className="text-center space-y-2">
            <Link href="/" className="inline-block">
              <span className="font-brand text-4xl text-plum-900">Kembang</span>
              <span className="block text-xs tracking-[0.35em] uppercase font-semibold text-plum-700/80 -mt-2">Berseri</span>
            </Link>
            <h1 className="text-2xl font-black text-plum-900 pt-2">Selamat datang kembali! 👋</h1>
            <p className="text-xs text-plum-800/70">Masuk ke akun Kembang Berseri-mu</p>
          </div>
          <button type="button" onClick={signInWithGoogle} className="w-full min-h-11 py-2.5 px-4 rounded-xl border border-plum-200 bg-white hover:bg-pastel-pink hover:border-plum-300 text-xs font-bold text-plum-900 flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600">
            <span className="text-blue-500 font-bold">G</span><span>Lanjutkan dengan Google</span>
          </button>
          <div className="relative flex items-center justify-center">
            <div className="border-t border-plum-100 w-full" />
            <span className="bg-white px-3 text-[11px] text-plum-800/50 uppercase font-semibold">atau masuk dengan email</span>
          </div>
          <form onSubmit={signIn} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-plum-900 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-plum-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input id="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="contoh@email.com" className="w-full pl-10 pr-4 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600" />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="password" className="text-xs font-bold text-plum-900">Kata Sandi</label>
                <button type="button" onClick={resetPassword} disabled={pending || resetCooldown > 0} className="text-xs text-plum-600 hover:underline disabled:opacity-50 cursor-pointer">{resetCooldown > 0 ? `Coba lagi dalam ${resetCooldown} dtk` : "Lupa kata sandi?"}</button>
              </div>
              <div className="relative">
                <input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Min. 8 karakter" className="w-full pl-4 pr-12 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword} title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex ui-tap items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-700">
                  <IconSwap active={showPassword} on={<EyeOff className="h-4 w-4" />} off={<Eye className="h-4 w-4" />} />
                </button>
              </div>
            </div>
            {(error || searchParams.get("error") === "auth") && (
              <p role="alert" className="text-xs text-red-600">
                {error || "Proses masuk gagal. Periksa pengaturan Google atau coba lagi."}
              </p>
            )}
            {message && <p role="status" className="text-xs text-green-700">{message}</p>}
            <button type="submit" disabled={pending} className="w-full min-h-11 py-3 rounded-full bg-plum-600 hover:bg-plum-700 hover:shadow-md disabled:bg-plum-300 disabled:cursor-not-allowed text-white font-bold text-xs transition-all cursor-pointer active:scale-[0.99] inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600">
              {pending ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Memproses...</span></> : "Masuk"}
            </button>
          </form>
          <div className="text-center text-xs text-plum-800/70 pt-2 border-t border-plum-50">
            Belum punya akun? <Link href="/daftar" className="font-bold text-plum-600 hover:underline">Daftar sekarang</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
