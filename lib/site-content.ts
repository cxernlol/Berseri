import { isAllowedSiteImageUrl } from "@/lib/site-assets";

export type HeroSlide = {
  id: string;
  subtitle: string;
  title: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  alt: string;
};

export type SiteGalleryImage = {
  id: string;
  image: string;
  alt: string;
};

export type SiteContent = {
  heroSlides: HeroSlide[];
  aboutStoryImage: string;
  aboutStoryAlt: string;
  aboutGallery: SiteGalleryImage[];
};

export const maxHeroSlides = 6;
export const maxGalleryImages = 12;

const defaultHeroSlides: HeroSlide[] = [
  {
    id: "slide-1",
    subtitle: "RANGKAIAN BUNGA SEGAR & ABADI",
    title: "Keindahan di Setiap Kelopak",
    buttonText: "LIHAT KATALOG",
    buttonLink: "#katalog",
    image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1920&q=85",
    alt: "Keindahan di Setiap Kelopak - Kembang Berseri",
  },
  {
    id: "slide-2",
    subtitle: "UNTUK MOMEN SPESIAL BERHARGA",
    title: "Buket & Dekorasi Bunga Custom",
    buttonText: "JELAJAHI KOLEKSI",
    buttonLink: "/katalog",
    image: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1920&q=85",
    alt: "Buket & Dekorasi Bunga Custom",
  },
  {
    id: "slide-3",
    subtitle: "PENGIRIMAN HARI YANG SAMA BANDUNG & SEKITARNYA",
    title: "Ungkapkan Perasaan Terdalammu",
    buttonText: "PESAN CUSTOM",
    buttonLink: "/katalog",
    image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=1920&q=85",
    alt: "Ungkapkan Perasaan Terdalammu",
  },
];

const defaultGalleryImages: SiteGalleryImage[] = [
  { id: "gallery-1", image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 1" },
  { id: "gallery-2", image: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 2" },
  { id: "gallery-3", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 3" },
  { id: "gallery-4", image: "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 4" },
  { id: "gallery-5", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 5" },
  { id: "gallery-6", image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=600&q=80", alt: "Galeri Karya 6" },
];

export const defaultSiteContent: SiteContent = {
  heroSlides: defaultHeroSlides,
  aboutStoryImage: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1000&q=80",
  aboutStoryAlt: "Florist merangkai bunga",
  aboutGallery: defaultGalleryImages,
};

function isHttpsImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function isSafeLink(value: string) {
  if (/\s|\\/.test(value)) return false;
  return /^#[A-Za-z0-9_-]+$/.test(value)
    || (value.startsWith("/") && !value.startsWith("//"))
    || (value.startsWith("https://") && value.length > "https://".length);
}

function text(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function uniqueId(value: unknown, prefix: string, index: number, seen: Set<string>) {
  const base = typeof value === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : `${prefix}-${index + 1}`;
  let id = base;
  let suffix = 2;
  while (seen.has(id)) id = `${base}-${suffix++}`;
  seen.add(id);
  return id;
}

export function normalizeSiteContent(value: unknown): SiteContent {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const seen = new Set<string>();

  const rawSlides = Array.isArray(raw.heroSlides) ? raw.heroSlides : [];
  const heroSlides = rawSlides.flatMap<HeroSlide>((item, index) => {
    if (!item || typeof item !== "object") return [];
    const slide = item as Record<string, unknown>;
    const title = text(slide.title, 120);
    const image = typeof slide.image === "string" ? slide.image.trim() : "";
    if (!title || !isHttpsImageUrl(image)) return [];
    const link = text(slide.buttonLink, 200);
    return [{
      id: uniqueId(slide.id, "slide", index, seen),
      subtitle: text(slide.subtitle, 120),
      title,
      buttonText: text(slide.buttonText, 40) || "LIHAT KATALOG",
      buttonLink: isSafeLink(link) ? link : "/katalog",
      image,
      alt: text(slide.alt, 160) || title,
    }];
  }).slice(0, maxHeroSlides);

  const gallerySeen = new Set<string>();
  const rawGallery = Array.isArray(raw.aboutGallery) ? raw.aboutGallery : [];
  const aboutGallery = rawGallery.flatMap<SiteGalleryImage>((item, index) => {
    if (!item || typeof item !== "object") return [];
    const entry = item as Record<string, unknown>;
    const image = typeof entry.image === "string" ? entry.image.trim() : "";
    if (!isHttpsImageUrl(image)) return [];
    return [{
      id: uniqueId(entry.id, "gallery", index, gallerySeen),
      image,
      alt: text(entry.alt, 160) || `Galeri Karya ${index + 1}`,
    }];
  }).slice(0, maxGalleryImages);

  const storyImage = typeof raw.aboutStoryImage === "string" ? raw.aboutStoryImage.trim() : "";
  return {
    heroSlides: heroSlides.length ? heroSlides : defaultHeroSlides.map((slide) => ({ ...slide })),
    aboutStoryImage: isHttpsImageUrl(storyImage) ? storyImage : defaultSiteContent.aboutStoryImage,
    aboutStoryAlt: text(raw.aboutStoryAlt, 160) || defaultSiteContent.aboutStoryAlt,
    aboutGallery: aboutGallery.length ? aboutGallery : defaultGalleryImages.map((entry) => ({ ...entry })),
  };
}

export type SiteContentValidation =
  | { ok: true; content: SiteContent }
  | { ok: false; message: string };

export function validateSiteContentInput(value: unknown): SiteContentValidation {
  const fail = (message: string): SiteContentValidation => ({ ok: false, message });
  if (!value || typeof value !== "object") return fail("Data konten tidak valid.");
  const raw = value as Record<string, unknown>;

  if (!Array.isArray(raw.heroSlides) || raw.heroSlides.length < 1 || raw.heroSlides.length > maxHeroSlides) {
    return fail(`Jumlah slide hero harus 1–${maxHeroSlides}.`);
  }
  const slideSeen = new Set<string>();
  const heroSlides: HeroSlide[] = [];
  for (let index = 0; index < raw.heroSlides.length; index++) {
    const item = raw.heroSlides[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("Data slide hero tidak valid.");
    const slide = item as Record<string, unknown>;
    const label = `Slide ${index + 1}`;
    const subtitle = typeof slide.subtitle === "string" ? slide.subtitle.trim() : "";
    const title = typeof slide.title === "string" ? slide.title.trim() : "";
    const buttonText = typeof slide.buttonText === "string" ? slide.buttonText.trim() : "";
    const buttonLink = typeof slide.buttonLink === "string" ? slide.buttonLink.trim() : "";
    const image = typeof slide.image === "string" ? slide.image.trim() : "";
    const alt = typeof slide.alt === "string" ? slide.alt.trim() : "";
    if (subtitle.length < 1 || subtitle.length > 120) return fail(`${label}: subjudul harus 1–120 karakter.`);
    if (title.length < 2 || title.length > 120) return fail(`${label}: judul harus 2–120 karakter.`);
    if (buttonText.length < 1 || buttonText.length > 40) return fail(`${label}: teks tombol harus 1–40 karakter.`);
    if (buttonLink.length < 1 || buttonLink.length > 200 || !isSafeLink(buttonLink)) {
      return fail(`${label}: tautan tombol tidak valid (gunakan "/halaman", "#katalog", atau https://).`);
    }
    if (!isAllowedSiteImageUrl(image)) return fail(`${label}: unggah foto atau gunakan URL gambar Unsplash/Supabase.`);
    if (alt.length < 1 || alt.length > 160) return fail(`${label}: teks alternatif gambar harus 1–160 karakter.`);
    heroSlides.push({
      id: uniqueId(slide.id, "slide", index, slideSeen),
      subtitle,
      title,
      buttonText,
      buttonLink,
      image,
      alt,
    });
  }

  const aboutStoryImage = typeof raw.aboutStoryImage === "string" ? raw.aboutStoryImage.trim() : "";
  const aboutStoryAlt = typeof raw.aboutStoryAlt === "string" ? raw.aboutStoryAlt.trim() : "";
  if (!isAllowedSiteImageUrl(aboutStoryImage)) {
    return fail("Foto Kisah Kami: unggah foto atau gunakan URL gambar Unsplash/Supabase.");
  }
  if (aboutStoryAlt.length < 1 || aboutStoryAlt.length > 160) {
    return fail("Foto Kisah Kami: teks alternatif gambar harus 1–160 karakter.");
  }

  if (!Array.isArray(raw.aboutGallery) || raw.aboutGallery.length < 1 || raw.aboutGallery.length > maxGalleryImages) {
    return fail(`Jumlah foto galeri harus 1–${maxGalleryImages}.`);
  }
  const gallerySeen = new Set<string>();
  const aboutGallery: SiteGalleryImage[] = [];
  for (let index = 0; index < raw.aboutGallery.length; index++) {
    const item = raw.aboutGallery[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("Data galeri tidak valid.");
    const entry = item as Record<string, unknown>;
    const image = typeof entry.image === "string" ? entry.image.trim() : "";
    const alt = typeof entry.alt === "string" ? entry.alt.trim() : "";
    if (!isAllowedSiteImageUrl(image)) {
      return fail(`Galeri ${index + 1}: unggah foto atau gunakan URL gambar Unsplash/Supabase.`);
    }
    if (alt.length < 1 || alt.length > 160) {
      return fail(`Galeri ${index + 1}: teks alternatif gambar harus 1–160 karakter.`);
    }
    aboutGallery.push({
      id: uniqueId(entry.id, "gallery", index, gallerySeen),
      image,
      alt,
    });
  }

  return { ok: true, content: { heroSlides, aboutStoryImage, aboutStoryAlt, aboutGallery } };
}

export function collectSiteImageUrls(content: SiteContent) {
  return [
    ...content.heroSlides.map((slide) => slide.image),
    content.aboutStoryImage,
    ...content.aboutGallery.map((entry) => entry.image),
  ];
}
