"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, Loader2, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { discardStagedSiteAsset, registerStagedSiteAsset, saveSiteContent } from "@/app/admin/actions";
import { useToast } from "@/components/ui/Toast";
import { MotionButton } from "@/components/ui/MotionButton";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSiteAssetPath, maxSiteAssetSize, siteAssetBucket } from "@/lib/site-assets";
import {
  maxGalleryImages,
  maxHeroSlides,
  validateSiteContentInput,
  type HeroSlide,
  type SiteContent,
  type SiteGalleryImage,
} from "@/lib/site-content";

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const inputClass = "mt-1 min-h-10 w-full rounded-xl border border-plum-200 bg-white px-3 py-2 text-base text-plum-950 outline-none transition-colors placeholder:text-plum-700/45 focus:border-plum-500 focus:ring-2 focus:ring-plum-200 sm:text-xs";
const primaryButtonClass = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-plum-700 hover:shadow-sm active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10";
const secondaryButtonClass = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-plum-200 bg-white px-4 py-2 text-xs font-semibold text-plum-700 transition-all hover:bg-plum-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10";

function cloneContent(content: SiteContent): SiteContent {
  return {
    heroSlides: content.heroSlides.map((slide) => ({ ...slide })),
    aboutStoryImage: content.aboutStoryImage,
    aboutStoryAlt: content.aboutStoryAlt,
    aboutGallery: content.aboutGallery.map((entry) => ({ ...entry })),
  };
}

function contentFingerprint(content: SiteContent) {
  return JSON.stringify({
    heroSlides: content.heroSlides.map((slide) => [slide.id, slide.subtitle, slide.title, slide.buttonText, slide.buttonLink, slide.image, slide.alt]),
    aboutStoryImage: content.aboutStoryImage,
    aboutStoryAlt: content.aboutStoryAlt,
    aboutGallery: content.aboutGallery.map((entry) => [entry.id, entry.image, entry.alt]),
  });
}

function removeStoredAssets(paths: string[]) {
  if (!paths.length) return;
  try {
    void createSupabaseBrowserClient().storage.from(siteAssetBucket).remove(paths).catch(() => {});
  } catch {
    // Storage cleanup is best-effort; unsaved uploads never affect storefront content.
  }
}

function cleanupStagedAssets(paths: string[]) {
  if (!paths.length) return;
  removeStoredAssets(paths);
  void Promise.all(paths.map((path) => discardStagedSiteAsset(path))).catch(() => {});
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-[11px] font-semibold text-plum-800/75">
      {label}
      {children}
    </label>
  );
}

function AdminImagePreview({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className="grid h-full w-full place-items-center bg-pastel-bg px-3 text-center text-[10px] text-plum-700/65">Pratinjau foto</div>;
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      className="object-cover"
      onError={() => setFailed(true)}
    />
  );
}

type RowActionButtonProps = {
  label: string;
  disabled: boolean;
  onClick: () => void;
  tone?: "default" | "danger";
  children: ReactNode;
};

function RowActionButton({ label, disabled, onClick, tone = "default", children }: RowActionButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 disabled:cursor-not-allowed disabled:opacity-35 ${tone === "danger" ? "border-red-300 text-red-800 hover:bg-red-50" : "border-plum-200 text-plum-700 hover:bg-plum-50"}`}
    >
      {children}
    </button>
  );
}

function moveItem<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function SiteContentEditor({ content }: { content: SiteContent }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [savedContent, setSavedContent] = useState<SiteContent>(() => cloneContent(content));
  const [draft, setDraft] = useState<SiteContent>(() => cloneContent(content));
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [selectedHeroId, setSelectedHeroId] = useState(content.heroSlides[0]?.id ?? "");
  const stagedRef = useRef<Map<string, string>>(new Map());
  const busy = saving || uploadingKey !== null;
  const dirty = contentFingerprint(draft) !== contentFingerprint(savedContent);
  const selectedHero = draft.heroSlides.find((slide) => slide.id === selectedHeroId) ?? draft.heroSlides[0];
  const selectedHeroIndex = selectedHero ? draft.heroSlides.findIndex((slide) => slide.id === selectedHero.id) : -1;

  useEffect(() => () => {
    const paths = [...stagedRef.current.values()];
    stagedRef.current.clear();
    cleanupStagedAssets(paths);
  }, []);

  function discardStaged(key: string) {
    const path = stagedRef.current.get(key);
    if (!path) return;
    stagedRef.current.delete(key);
    cleanupStagedAssets([path]);
  }

  function discardAllStaged() {
    const paths = [...stagedRef.current.values()];
    stagedRef.current.clear();
    cleanupStagedAssets(paths);
  }

  function updateHero(id: string, patch: Partial<HeroSlide>) {
    setDraft((current) => ({
      ...current,
      heroSlides: current.heroSlides.map((slide) => slide.id === id ? { ...slide, ...patch } : slide),
    }));
    setSelectedHeroId(id);
    setFormError("");
  }

  function updateGallery(id: string, patch: Partial<SiteGalleryImage>) {
    setDraft((current) => ({
      ...current,
      aboutGallery: current.aboutGallery.map((entry) => entry.id === id ? { ...entry, ...patch } : entry),
    }));
    setFormError("");
  }

  function addHeroSlide() {
    if (draft.heroSlides.length >= maxHeroSlides) return;
    const id = `slide-${crypto.randomUUID()}`;
    setDraft((current) => ({
      ...current,
      heroSlides: [
        ...current.heroSlides,
        {
          id,
          subtitle: "",
          title: "",
          buttonText: "LIHAT KATALOG",
          buttonLink: "/katalog",
          image: "",
          alt: "",
        },
      ],
    }));
    setFormError("");
  }

  function removeHeroSlide(id: string) {
    if (draft.heroSlides.length <= 1) return;
    const index = draft.heroSlides.findIndex((slide) => slide.id === id);
    const remaining = draft.heroSlides.filter((slide) => slide.id !== id);
    if (selectedHeroId === id) setSelectedHeroId(remaining[Math.max(0, index - 1)]?.id ?? remaining[0]?.id ?? "");
    setDraft((current) => ({ ...current, heroSlides: current.heroSlides.filter((slide) => slide.id !== id) }));
    setFormError("");
  }

  async function deleteHeroSlide(id: string) {
    const slide = draft.heroSlides.find((item) => item.id === id);
    const path = slide ? getSiteAssetPath(slide.image) : null;
    if (path) {
      const cleanup = await discardStagedSiteAsset(path);
      if (!cleanup.success) showToast(cleanup.message, "error");
    }
    removeHeroSlide(id);
  }

  function addGalleryImage() {
    if (draft.aboutGallery.length >= maxGalleryImages) return;
    setDraft((current) => ({
      ...current,
      aboutGallery: [
        ...current.aboutGallery,
        { id: `gallery-${crypto.randomUUID()}`, image: "", alt: "" },
      ],
    }));
    setFormError("");
  }

  function removeGalleryImage(id: string) {
    if (draft.aboutGallery.length <= 1) return;
    discardStaged(`gallery:${id}`);
    setDraft((current) => ({ ...current, aboutGallery: current.aboutGallery.filter((entry) => entry.id !== id) }));
    setFormError("");
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>, slotKey: string, apply: (url: string) => void) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || saving) return;
    if (!allowedImageTypes.includes(file.type) || file.size > maxSiteAssetSize) {
      showToast("Pilih JPG, PNG, WebP, atau AVIF dengan ukuran maksimal 8 MB.", "error");
      return;
    }

    let uploadPath = "";
    setUploadingKey(slotKey);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        showToast("Sesi admin tidak ditemukan. Silakan masuk kembali.", "error");
        return;
      }
      const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      uploadPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from(siteAssetBucket).upload(uploadPath, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });
      if (error) {
        showToast("Foto gagal diunggah. Pastikan migrasi storage sudah dijalankan.", "error");
        return;
      }

      const registered = await registerStagedSiteAsset(uploadPath);
      if (!registered.success) {
        await supabase.storage.from(siteAssetBucket).remove([uploadPath]);
        showToast(registered.message, "error");
        return;
      }
      const { data: { publicUrl } } = supabase.storage.from(siteAssetBucket).getPublicUrl(uploadPath);
      const previous = stagedRef.current.get(slotKey);
      stagedRef.current.set(slotKey, uploadPath);
      if (previous) cleanupStagedAssets([previous]);
      apply(publicUrl);
      setFormError("");
      showToast("Foto diunggah. Simpan perubahan untuk menerapkan.", "success");
    } catch {
      if (uploadPath) {
        const cleanup = await discardStagedSiteAsset(uploadPath).catch(() => null);
        if (!cleanup?.success) {
          await createSupabaseBrowserClient().storage.from(siteAssetBucket).remove([uploadPath]).catch(() => {});
        }
      }
      showToast("Foto gagal diunggah. Periksa koneksi dan coba lagi.", "error");
    } finally {
      setUploadingKey(null);
    }
  }

  function resetChanges() {
    if (busy) return;
    discardAllStaged();
    setDraft(cloneContent(savedContent));
    setFormError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const validation = validateSiteContentInput(draft);
    if (!validation.ok) {
      setFormError(validation.message);
      showToast(validation.message, "error");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const result = await saveSiteContent(validation.content);
      if (!result.success) {
        setFormError(result.message);
        showToast(result.message, "error");
        return;
      }
      stagedRef.current.clear();
      const saved = cloneContent(validation.content);
      setDraft(saved);
      setSavedContent(saved);
      showToast(result.message, "success");
      router.refresh();
    } catch {
      const message = "Konten gagal disimpan. Periksa koneksi dan coba lagi.";
      setFormError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  function uploadControl(slotKey: string, onUploaded: (url: string) => void, hint?: string) {
    const uploading = uploadingKey === slotKey;
    return (
      <div>
        <label className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-plum-200 bg-white px-3 py-2 text-[11px] font-bold text-plum-700 transition-colors hover:bg-plum-50 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-plum-600 ${busy ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
          {uploading ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <Upload aria-hidden="true" className="h-3.5 w-3.5" />}
          {uploading ? "Mengunggah foto..." : "Unggah foto"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            disabled={busy}
            onChange={(event) => void handleUpload(event, slotKey, onUploaded)}
          />
        </label>
        <p className="mt-1 text-[10px] font-normal text-plum-800/55">{hint ?? "JPG, PNG, WebP, atau AVIF, maks. 8 MB."}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 border-b border-plum-100 pb-5">
        <h2 id="content-title" className="text-lg font-bold">Konten beranda dan Tentang Kami</h2>
        <p className="mt-1 max-w-3xl text-xs text-plum-800/65">
          Atur slide hero di beranda serta foto Kisah Kami dan galeri di halaman Tentang Kami. Perubahan baru tampil di toko setelah disimpan.
        </p>
      </div>

      <div className="space-y-5">
        <section aria-labelledby="hero-content-title" className="rounded-2xl border border-plum-100 bg-pastel-bg/40 p-3 sm:p-4">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 id="hero-content-title" className="text-sm font-bold">Hero slider beranda</h3>
              <p className="mt-0.5 text-[11px] text-plum-800/65">{`Tampil di bagian paling atas beranda. Maksimal ${maxHeroSlides} slide.`}</p>
            </div>
            <button
              type="button"
              onClick={addHeroSlide}
              disabled={busy || draft.heroSlides.length >= maxHeroSlides}
              className={`${primaryButtonClass} w-full sm:w-auto`}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />Tambah slide
            </button>
          </div>

          <div className="mb-3">
            <label className="block text-[11px] font-semibold text-plum-800/75">
              Pilih slide untuk diedit
              <select
                value={selectedHero?.id ?? ""}
                onChange={(event) => setSelectedHeroId(event.target.value)}
                disabled={busy}
                className="mt-1 min-h-10 w-full rounded-xl border border-plum-200 bg-white px-3 py-2 text-xs font-semibold text-plum-900 outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-200"
              >
                {draft.heroSlides.map((slide, index) => <option key={slide.id} value={slide.id}>Slide {index + 1}{slide.title ? ` — ${slide.title}` : ""}</option>)}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            {selectedHero ? (() => {
              const slide = selectedHero;
              const index = selectedHeroIndex;
              const slotKey = `hero:${slide.id}`;
              return (
                <article key={slide.id} className="rounded-xl border border-plum-100 bg-white p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-plum-900">Slide {index + 1}</p>
                    <div className="flex items-center gap-1.5">
                      <RowActionButton label="Naikkan slide" disabled={busy || index === 0} onClick={() => setDraft((current) => ({ ...current, heroSlides: moveItem(current.heroSlides, index, index - 1) }))}>
                        <ChevronUp aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                      <RowActionButton label="Turunkan slide" disabled={busy || index === draft.heroSlides.length - 1} onClick={() => setDraft((current) => ({ ...current, heroSlides: moveItem(current.heroSlides, index, index + 1) }))}>
                        <ChevronDown aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                      <RowActionButton label={`Hapus slide ${index + 1}`} tone="danger" disabled={busy || draft.heroSlides.length <= 1} onClick={() => void deleteHeroSlide(slide.id)}>
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
                    <div className="space-y-2">
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-plum-100 bg-pastel-pink">
                        <AdminImagePreview key={slide.image} src={slide.image} alt={slide.alt || slide.title || `Slide ${index + 1}`} sizes="220px" />
                      </div>
                      {uploadControl(slotKey, (url) => updateHero(slide.id, { image: url }), "Disarankan 1920×1080. JPG, PNG, WebP, atau AVIF, maks. 8 MB.")}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Judul slide">
                        <input required minLength={2} maxLength={120} className={inputClass} value={slide.title} onChange={(event) => updateHero(slide.id, { title: event.target.value })} />
                      </Field>
                      <Field label="Subjudul">
                        <input required minLength={1} maxLength={120} className={inputClass} value={slide.subtitle} onChange={(event) => updateHero(slide.id, { subtitle: event.target.value })} />
                      </Field>
                      <Field label="Teks tombol">
                        <input required minLength={1} maxLength={40} className={inputClass} value={slide.buttonText} onChange={(event) => updateHero(slide.id, { buttonText: event.target.value })} />
                      </Field>
                      <Field label="Tautan tombol">
                        <input required maxLength={200} className={inputClass} value={slide.buttonLink} onChange={(event) => updateHero(slide.id, { buttonLink: event.target.value })} placeholder="/katalog, #katalog, atau https://..." />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field label="Teks alternatif gambar (alt)">
                          <input required maxLength={160} className={inputClass} value={slide.alt} onChange={(event) => updateHero(slide.id, { alt: event.target.value })} placeholder="Deskripsi singkat isi foto" />
                        </Field>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })() : null}
          </div>
        </section>

        <section aria-labelledby="story-content-title" className="rounded-2xl border border-plum-100 bg-pastel-bg/40 p-3 sm:p-4">
          <h3 id="story-content-title" className="text-sm font-bold">Kisah Kami (Tentang Kami)</h3>
          <p className="mt-0.5 text-[11px] text-plum-800/65">Foto utama di samping cerita Kembang Berseri pada halaman Tentang Kami.</p>
          <div className="mt-3 grid gap-4 md:grid-cols-[260px_minmax(0,1fr)] md:items-start">
            <div className="space-y-2">
              <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl border border-plum-100 bg-pastel-pink">
                <AdminImagePreview key={draft.aboutStoryImage} src={draft.aboutStoryImage} alt={draft.aboutStoryAlt || "Kisah Kami"} sizes="260px" />
              </div>
              {uploadControl("story", (url) => {
                setDraft((current) => ({ ...current, aboutStoryImage: url }));
                setFormError("");
              }, "Disarankan rasio 4:3. JPG, PNG, WebP, atau AVIF, maks. 8 MB.")}
            </div>
            <div>
              <Field label="Teks alternatif gambar (alt)">
                <input
                  required
                  maxLength={160}
                  className={inputClass}
                  value={draft.aboutStoryAlt}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, aboutStoryAlt: event.target.value }));
                    setFormError("");
                  }}
                  placeholder="Deskripsi singkat isi foto"
                />
              </Field>
            </div>
          </div>
        </section>

        <section aria-labelledby="gallery-content-title" className="rounded-2xl border border-plum-100 bg-pastel-bg/40 p-3 sm:p-4">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 id="gallery-content-title" className="text-sm font-bold">Galeri Karya (Tentang Kami)</h3>
              <p className="mt-0.5 text-[11px] text-plum-800/65">{`Foto kotak pada bagian Galeri di halaman Tentang Kami. Maksimal ${maxGalleryImages} foto.`}</p>
            </div>
            <button
              type="button"
              onClick={addGalleryImage}
              disabled={busy || draft.aboutGallery.length >= maxGalleryImages}
              className={`${primaryButtonClass} w-full sm:w-auto`}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />Tambah foto
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {draft.aboutGallery.map((entry, index) => {
              const slotKey = `gallery:${entry.id}`;
              return (
                <article key={entry.id} className="rounded-xl border border-plum-100 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-plum-900">Foto {index + 1}</p>
                    <div className="flex items-center gap-1.5">
                      <RowActionButton label={`Naikkan foto ${index + 1}`} disabled={busy || index === 0} onClick={() => setDraft((current) => ({ ...current, aboutGallery: moveItem(current.aboutGallery, index, index - 1) }))}>
                        <ChevronUp aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                      <RowActionButton label={`Turunkan foto ${index + 1}`} disabled={busy || index === draft.aboutGallery.length - 1} onClick={() => setDraft((current) => ({ ...current, aboutGallery: moveItem(current.aboutGallery, index, index + 1) }))}>
                        <ChevronDown aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                      <RowActionButton label={`Hapus foto ${index + 1}`} tone="danger" disabled={busy || draft.aboutGallery.length <= 1} onClick={() => removeGalleryImage(entry.id)}>
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </RowActionButton>
                    </div>
                  </div>

                  <div className="mt-2 space-y-2">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-plum-100 bg-pastel-pink">
                      <AdminImagePreview key={entry.image} src={entry.image} alt={entry.alt || `Galeri Karya ${index + 1}`} sizes="(max-width: 640px) 100vw, 33vw" />
                    </div>
                    {uploadControl(slotKey, (url) => updateGallery(entry.id, { image: url }), "Disarankan foto persegi. Maks. 8 MB.")}
                    <Field label="Teks alternatif gambar (alt)">
                      <input required maxLength={160} className={inputClass} value={entry.alt} onChange={(event) => updateGallery(entry.id, { alt: event.target.value })} placeholder="Deskripsi singkat isi foto" />
                    </Field>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {formError ? <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{formError}</p> : null}

      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-plum-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-plum-800/60">{dirty ? "Ada perubahan yang belum disimpan." : "Semua perubahan sudah tersimpan."}</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" onClick={resetChanges} disabled={!dirty || busy} className={`${secondaryButtonClass} w-full sm:w-auto`}>
            <RotateCcw aria-hidden="true" className="h-4 w-4" />Batalkan perubahan
          </button>
          <MotionButton type="submit" disabled={!dirty || busy} className={`${primaryButtonClass} w-full sm:w-auto`}>
            {saving ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Menyimpan…</span></> : uploadingKey ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Mengunggah foto…</span></> : <><Check aria-hidden="true" className="h-4 w-4" /><span>Simpan perubahan</span></>}
          </MotionButton>
        </div>
      </div>
    </form>
  );
}
