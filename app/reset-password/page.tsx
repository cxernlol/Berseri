"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { IconSwap } from "@/components/ui/IconSwap";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const hasCallbackError = new URLSearchParams(window.location.search).get("error") === "auth";
    void supabase.auth.getSession().then(({ data }) => {
      const validSession = Boolean(data.session) && !hasCallbackError;
      setHasRecoverySession(validSession);
      if (hasCallbackError) setError("Tautan reset tidak dapat diverifikasi. Minta tautan baru dari halaman masuk.");
      else if (!validSession) setError("Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.");
      setCheckingSession(false);
    });
  }, []);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!hasRecoverySession) return setError("Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.");
    if (password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    if (password !== confirmation) return setError("Konfirmasi kata sandi tidak cocok.");
    setPending(true);
    const { error } = await createSupabaseBrowserClient().auth.updateUser({ password });
    setPending(false);
    if (error) return setError(error.message);
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/masuk");
  }

  const inputClass =
    "w-full px-4 py-2.5 pr-12 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 disabled:opacity-60";

  return (
    <main className="min-h-screen bg-pastel-bg flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div>
          <Link
            href="/masuk"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-plum-800 hover:text-plum-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke masuk</span>
          </Link>
        </div>

        <div className="bg-white p-7 sm:p-9 rounded-2xl border border-plum-100 space-y-6">
          <div className="text-center space-y-1.5">
            <Link href="/" className="inline-block">
              <span className="font-brand text-4xl text-plum-900">Kembang</span>
              <span className="block text-xs tracking-[0.35em] uppercase font-semibold text-plum-700/80 -mt-2">
                Berseri
              </span>
            </Link>
            <h1 className="text-2xl font-bold text-plum-900 pt-2">Buat kata sandi baru</h1>
            <p className="text-xs text-plum-800/70">Gunakan minimal 8 karakter untuk keamanan akunmu.</p>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </p>
          ) : null}

          <form onSubmit={updatePassword} className="space-y-4">
            <label className="block text-xs font-bold text-plum-900">
              Kata sandi baru
              <span className="relative mt-1.5 block">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={checkingSession || !hasRecoverySession}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Min. 8 karakter"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 inline-flex ui-tap -translate-y-1/2 items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-plum-700"
                >
                  <IconSwap active={showPassword} on={<EyeOff className="h-4 w-4" />} off={<Eye className="h-4 w-4" />} />
                </button>
              </span>
            </label>

            <label className="block text-xs font-bold text-plum-900">
              Ulangi kata sandi
              <span className="relative mt-1.5 block">
                <input
                  type={showConfirmation ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={checkingSession || !hasRecoverySession}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmation((visible) => !visible)}
                  aria-label={showConfirmation ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                  aria-pressed={showConfirmation}
                  className="absolute right-1 top-1/2 inline-flex ui-tap -translate-y-1/2 items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-plum-700"
                >
                  <IconSwap active={showConfirmation} on={<EyeOff className="h-4 w-4" />} off={<Eye className="h-4 w-4" />} />
                </button>
              </span>
            </label>

            <button
              type="submit"
              disabled={pending || checkingSession || !hasRecoverySession}
              className="w-full py-3 rounded-full bg-plum-600 hover:bg-plum-700 disabled:bg-plum-300 text-white font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {checkingSession ? "Memeriksa tautan..." : pending ? "Memproses..." : "Simpan kata sandi"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
