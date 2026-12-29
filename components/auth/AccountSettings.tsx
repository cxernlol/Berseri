"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, Save } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { IconSwap } from "@/components/ui/IconSwap";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AccountSettings({ username, phone }: { username: string; phone: string }) {
  const [name, setName] = useState(username);
  const [phoneNumber, setPhoneNumber] = useState(phone);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const { showToast } = useToast();

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      showToast("Nama pengguna wajib diisi.", "error");
      return;
    }

    setSavingProfile(true);
    const { error } = await createSupabaseBrowserClient().auth.updateUser({
      data: { username: cleanName, phone: phoneNumber.trim() },
    });
    setSavingProfile(false);
    showToast(error ? "Profil gagal diperbarui. Coba lagi." : "Profil berhasil diperbarui.", error ? "error" : "success");
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 8) {
      showToast("Kata sandi baru minimal 8 karakter.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Konfirmasi kata sandi belum cocok.", "error");
      return;
    }

    setSavingPassword(true);
    const { error } = await createSupabaseBrowserClient().auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) {
      showToast("Kata sandi gagal diperbarui. Coba lagi.", "error");
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    showToast("Kata sandi berhasil diperbarui.", "success");
  }

  const inputClass = "mt-1.5 w-full rounded-xl border border-plum-200 bg-[#fcfaf9] px-3.5 py-2.5 text-sm text-plum-900 outline-none transition focus:border-plum-500 focus:ring-2 focus:ring-plum-200";
  const buttonClass = "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-plum-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="space-y-5">
      <form onSubmit={saveProfile} className="rounded-3xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-plum-900">Informasi profil</h2>
          <p className="mt-1 text-xs text-plum-800/60">Perbarui nama pengguna dan nomor telepon.</p>
        </div>
        <div className="grid gap-x-4 gap-y-1.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="flex flex-col text-xs font-semibold text-plum-800/75">
            Nama pengguna
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} autoComplete="nickname" maxLength={40} required />
          </label>
          <label className="flex flex-col text-xs font-semibold text-plum-800/75">
            Nomor telepon
            <input className={inputClass} type="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} autoComplete="tel" maxLength={24} placeholder="+62 812-3456-7890" aria-describedby="profile-phone-help" />
          </label>
          <p id="profile-phone-help" className="text-xs text-plum-800/65 xl:col-start-2 xl:row-start-2">Nomor disimpan di profil dan belum diverifikasi lewat SMS.</p>
          <button className={`${buttonClass} mt-2 justify-self-end xl:col-start-3 xl:row-start-1 xl:mt-0 xl:self-end`} type="submit" disabled={savingProfile}><Save aria-hidden="true" className="h-4 w-4" />{savingProfile ? "Menyimpan..." : "Simpan profil"}</button>
        </div>
      </form>

      <form onSubmit={savePassword} className="rounded-3xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pastel-pink text-plum-700"><LockKeyhole aria-hidden="true" className="h-5 w-5" /></span>
          <div><h2 className="text-lg font-bold text-plum-900">Ubah kata sandi</h2><p className="mt-1 text-xs text-plum-800/60">Gunakan minimal 8 karakter.</p></div>
        </div>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-end">
          <label className="block text-xs font-semibold text-plum-800/75">
            Kata sandi baru
            <span className="relative mt-1.5 block">
              <input className={`${inputClass} mt-0 pr-12`} type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={8} required />
              <button type="button" onClick={() => setShowNewPassword((visible) => !visible)} aria-label={showNewPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showNewPassword} className="absolute right-1 top-1/2 inline-flex ui-tap -translate-y-1/2 items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-700">
                <IconSwap active={showNewPassword} on={<EyeOff className="h-4 w-4" />} off={<Eye className="h-4 w-4" />} />
              </button>
            </span>
          </label>
          <label className="block text-xs font-semibold text-plum-800/75">
            Konfirmasi kata sandi baru
            <span className="relative mt-1.5 block">
              <input className={`${inputClass} mt-0 pr-12`} type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} required />
              <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showConfirmPassword} className="absolute right-1 top-1/2 inline-flex ui-tap -translate-y-1/2 items-center justify-center rounded-full text-plum-700 hover:bg-plum-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-700">
                <IconSwap active={showConfirmPassword} on={<EyeOff className="h-4 w-4" />} off={<Eye className="h-4 w-4" />} />
              </button>
            </span>
          </label>
          <button className={`${buttonClass} justify-self-end`} type="submit" disabled={savingPassword}><LockKeyhole aria-hidden="true" className="h-4 w-4" />{savingPassword ? "Memperbarui..." : "Perbarui kata sandi"}</button>
        </div>
      </form>
    </div>
  );
}
