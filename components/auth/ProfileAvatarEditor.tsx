"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const bucket = "avatars";
const maxSize = 2 * 1024 * 1024;

export function ProfileAvatarEditor({ username, avatarPath, fallbackUrl }: { username: string; avatarPath: string | null; fallbackUrl: string | null }) {
  const [path, setPath] = useState(avatarPath);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const imageUrl = path ? signedUrl : fallbackUrl;
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!path) return;
    let active = true;
    const refreshUrl = () => createSupabaseBrowserClient().storage.from(bucket).createSignedUrl(path, 3600).then(({ data }) => {
      if (active) setSignedUrl(data?.signedUrl ?? null);
    });
    void refreshUrl();
    const timer = window.setInterval(refreshUrl, 50 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [path]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxSize) {
      showToast("Pilih JPG, PNG, atau WebP dengan ukuran maksimal 2 MB.", "error");
      return;
    }

    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (!user || userError) { setBusy(false); showToast("Sesi akun tidak ditemukan. Silakan masuk kembali.", "error"); return; }
    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const newPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(newPath, file, { contentType: file.type, cacheControl: "3600" });
    if (uploadError) { setBusy(false); showToast("Foto gagal diunggah. Coba lagi.", "error"); return; }
    const { error: updateError } = await supabase.auth.updateUser({ data: { avatar_path: newPath } });
    if (updateError) {
      await supabase.storage.from(bucket).remove([newPath]);
      setBusy(false);
      showToast("Foto gagal disimpan ke profil. Coba lagi.", "error");
      return;
    }
    if (path?.startsWith(`${user.id}/`)) await supabase.storage.from(bucket).remove([path]);
    setSignedUrl(null);
    setPath(newPath);
    setBusy(false);
    showToast("Foto profil berhasil diperbarui.", "success");
  }

  async function remove() {
    if (!path) return;
    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); showToast("Sesi akun tidak ditemukan. Silakan masuk kembali.", "error"); return; }
    const { error } = await supabase.auth.updateUser({ data: { avatar_path: null } });
    if (error) { setBusy(false); showToast("Foto profil gagal dihapus. Coba lagi.", "error"); return; }
    const oldPath = path;
    setSignedUrl(null);
    setPath(null);
    if (oldPath.startsWith(`${user.id}/`)) await supabase.storage.from(bucket).remove([oldPath]);
    setBusy(false);
    showToast("Foto profil berhasil dihapus.", "success");
  }

  return (
    <div className="flex shrink-0 flex-col items-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-plum-200 bg-pastel-bg text-2xl font-bold uppercase text-plum-700 sm:h-24 sm:w-24 sm:text-3xl">
        {imageUrl ? <Image src={imageUrl} alt={`Foto profil ${username}`} width={96} height={96} unoptimized className="h-full w-full object-cover" /> : username.slice(0, 1)}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold sm:mt-3 sm:text-xs">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-1 text-plum-700 hover:text-plum-900">
          <ImagePlus aria-hidden="true" className="h-4 w-4" />{busy ? "Mengunggah..." : path ? "Ubah foto" : "Tambah foto"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={upload} />
        </label>
        {path ? <button type="button" disabled={busy} onClick={remove} className="inline-flex min-h-9 items-center gap-1 text-plum-800/60 hover:text-red-700 disabled:opacity-50"><Trash2 aria-hidden="true" className="h-3.5 w-3.5" />Hapus</button> : null}
      </div>
      <p className="mt-0.5 text-[10px] text-plum-800/50">JPG, PNG, WebP · maks. 2 MB</p>
    </div>
  );
}
