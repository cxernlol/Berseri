export const SITE_URL = "https://www.kembangberseri.my.id";
export const SITE_NAME = "Kembang Berseri";
// Set NEXT_PUBLIC_ALLOW_INDEXING=true in Vercel Production only when the shop is ready to launch.
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
export const SITE_DESCRIPTION =
  "Pesan buket bunga segar Kembang Berseri untuk wisuda, ulang tahun, pernikahan, dan momen spesial. Dirangkai dengan cermat di Bandung.";

export const STORE_CONTACT = {
  phoneLabel: "+62 858-1041-3089",
  phoneHref: "tel:+6285810413089",
  instagramHandle: "@kembangberseri",
  instagramUrl: "https://www.instagram.com/kembangberseri",
  addressLocality: "Bandung",
  addressRegion: "Jawa Barat",
  addressCountry: "ID",
  openingHoursLabel: "Senin–Sabtu, 08.00–20.00 WIB",
  openingDays: [
    "https://schema.org/Monday",
    "https://schema.org/Tuesday",
    "https://schema.org/Wednesday",
    "https://schema.org/Thursday",
    "https://schema.org/Friday",
    "https://schema.org/Saturday",
  ],
  opens: "08:00",
  closes: "20:00",
} as const;

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}
