"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/language/LanguageProvider";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";

export default function RegisterPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const { data, error } = await createSupabaseBrowserClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setPending(false);
    if (error) return setError(error.message);
    if (data.session && data.user) {
      const { error: loginError } = await createSupabaseBrowserClient().from("user_logins").insert({
        user_id: data.user.id,
        provider: "email",
      });
      if (loginError) console.error("Failed to record login history");
      router.replace("/dashboard");
      router.refresh();
    } else {
      setMessage("Periksa email Anda untuk mengonfirmasi akun.");
    }
  }

  async function signUpWithGoogle() {
    setError("");
    const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="min-h-screen bg-pastel-bg flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-plum-800 hover:text-plum-600 transition-colors">
            <ArrowLeft className="w-4 h-4" /><span>Kembali</span>
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-plum-100 shadow-md space-y-6">
          <div className="text-center space-y-2">
            <Link href="/" className="inline-block">
              <span className="font-brand text-4xl text-plum-900">Kembang</span>
              <span className="block text-xs tracking-[0.35em] uppercase font-semibold text-plum-700/80 -mt-2">Berseri</span>
            </Link>
            <h1 className="text-xl font-black text-plum-900 pt-2">Buat Akun Baru 🌸</h1>
            <p className="text-xs text-plum-800/70">Bergabunglah dengan komunitas Kembang Berseri</p>
          </div>
          <button type="button" onClick={signUpWithGoogle} className="w-full py-2.5 px-4 rounded-xl border border-plum-200 bg-white hover:bg-pastel-pink text-xs font-bold text-plum-900 flex items-center justify-center gap-2.5 transition-colors shadow-2xs">
            <span className="text-blue-500 font-bold">G</span><span>Daftar dengan Google</span>
          </button>
          <div className="relative flex items-center justify-center">
            <div className="border-t border-plum-100 w-full" />
            <span className="bg-white px-3 text-[11px] text-plum-800/50 uppercase font-semibold">atau daftar dengan email</span>
          </div>
          <form onSubmit={signUp} className="space-y-3.5">
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-plum-900 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-plum-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input id="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="contoh@email.com" className="w-full pl-10 pr-4 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:border-plum-600" />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-plum-900 mb-1">Kata Sandi</label>
              <div className="relative">
                <input id="password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Min. 8 karakter" className="w-full pl-4 pr-12 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:border-plum-600" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword} title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-700">
                  {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-start gap-2 pt-1 text-[11px] text-plum-800/80">
              <input type="checkbox" required aria-label={language === "id" ? "Setujui syarat dan kebijakan privasi" : "Agree to the terms and privacy policy"} aria-describedby="registration-legal-copy" className="mt-0.5 accent-plum-700" />
              <p id="registration-legal-copy">
                {language === "id" ? "Saya setuju dengan " : "I agree to the "}
                <Link href="/syarat-ketentuan" className="font-semibold text-plum-700 underline underline-offset-2">{language === "id" ? "Syarat & Ketentuan" : "Terms and Conditions"}</Link>
                {language === "id" ? " dan " : " and "}
                <Link href="/kebijakan-privasi" className="font-semibold text-plum-700 underline underline-offset-2">{language === "id" ? "Kebijakan Privasi" : "Privacy Policy"}</Link>.
              </p>
            </div>
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            {message && <p role="status" className="text-xs text-green-700">{message}</p>}
            <button type="submit" disabled={pending} className="w-full py-3 rounded-full bg-plum-600 hover:bg-plum-700 disabled:bg-plum-300 text-white font-bold text-xs shadow-sm transition-all">
              {pending ? "Memproses..." : "Daftar"}
            </button>
          </form>
          <div className="text-center text-xs text-plum-800/70 pt-2 border-t border-plum-50">
            Sudah punya akun? <Link href="/masuk" className="font-bold text-plum-600 hover:underline">Masuk di sini</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
