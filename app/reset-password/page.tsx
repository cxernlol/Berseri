"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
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
    if (password !== confirmation) return setError("Konfirmasi kata sandi tidak cocok.");
    setPending(true);
    const { error } = await createSupabaseBrowserClient().auth.updateUser({ password });
    setPending(false);
    if (error) return setError(error.message);
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/masuk");
  }

  return (
    <main className="min-h-screen bg-pastel-bg flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-3xl border border-plum-100 shadow-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black text-plum-900">Buat kata sandi baru</h1>
          <p className="text-xs text-plum-800/70">Pilih kata sandi minimal 8 karakter.</p>
        </div>
        <form onSubmit={updatePassword} className="space-y-4">
          <label className="block text-xs font-bold text-plum-900">Kata sandi baru
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full px-4 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl" />
          </label>
          <label className="block text-xs font-bold text-plum-900">Ulangi kata sandi
            <input type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1 w-full px-4 py-2.5 text-xs bg-pastel-bg border border-plum-200 rounded-xl" />
          </label>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          <button type="submit" disabled={pending || checkingSession || !hasRecoverySession} className="w-full py-3 rounded-full bg-plum-600 hover:bg-plum-700 disabled:bg-plum-300 text-white font-bold text-xs">{checkingSession ? "Memeriksa tautan..." : pending ? "Memproses..." : "Simpan kata sandi"}</button>
        </form>
        <p className="text-center text-xs"><Link href="/masuk" className="text-plum-600 hover:underline">Kembali ke masuk</Link></p>
      </div>
    </main>
  );
}
