import { Product, ProductCategory } from "@/types";

export function getAllCategories(): ProductCategory[] {
  return [
    "Wisuda",
    "Ulang Tahun",
    "Anniversary",
    "Pernikahan",
    "Bela Sungkawa",
    "Ucapan",
  ];
}

export interface FilterOptions {
  query?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "terlaris" | "termurah" | "termahal" | "rating";
}

const searchAliases: Record<string, string> = {
  bouquet: "buket",
  flower: "bunga",
  flowers: "bunga",
  rose: "mawar",
  roses: "mawar",
  rossa: "mawar",
  sunflower: "bunga matahari",
  tulip: "tulip",
  romantic: "romantis",
  cheerful: "ceria",
  dreamy: "impian",
  white: "putih",
  red: "merah",
  pastel: "pastel",
  mix: "campuran",
};

const searchPhraseAliases: Record<string, string> = {
  "bouquet mawar rossa romantis": "romantis merah mawar buket",
  "romantic red rose bouquet": "romantis merah mawar buket",
  "buket tulip pastel dreamy": "impian pastel tulip buket",
  "dreamy pastel tulip bouquet": "impian pastel tulip buket",
  "bouquet sunflower ceria": "ceria bunga matahari buket",
  "cheerful sunflower bouquet": "ceria bunga matahari buket",
  "buket mawar putih duka": "putih mawar duka buket",
  "white rose sympathy bouquet": "putih mawar duka buket",
  "bouquet mix pastel romantis": "romantis campuran pastel buket",
  "romantic pastel mix bouquet": "romantis campuran pastel buket",
};

function normalizeSearchText(value: string) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const phraseAlias = searchPhraseAliases[normalized];
  if (phraseAlias) return phraseAlias;
  return normalized
    .split(/\s+/)
    .map((word) => searchAliases[word] ?? word)
    .join(" ");
}

export function filterAndSortProducts(
  products: Product[],
  options: FilterOptions
): Product[] {
  let result = [...products];

  if (options.query && options.query.trim() !== "") {
    const q = normalizeSearchText(options.query);
    if (!q) return [];
    result = result.filter(
      (p) => [
        p.nama,
        p.slug,
        p.label ?? "",
        p.deskripsi,
        p.maknaBunga ?? "",
        ...p.kategori,
        ...(p.isiPaket ?? []),
        ...(p.pilihanKustomisasi ?? []),
        ...(p.ulasan ?? []).map((review) => review.comment),
      ].some((value) => {
        const searchable = normalizeSearchText(value);
        return searchable.includes(q) || q.split(" ").every((word) => searchable.includes(word));
      })
    );
  }

  if (options.category && options.category !== "Semua") {
    result = result.filter((p) =>
      p.kategori.includes(options.category as ProductCategory)
    );
  }

  if (options.minPrice !== undefined && options.minPrice > 0) {
    result = result.filter((p) => p.harga >= (options.minPrice || 0));
  }

  if (options.maxPrice !== undefined && options.maxPrice > 0) {
    result = result.filter((p) => p.harga <= (options.maxPrice || Infinity));
  }

  if (options.sortBy) {
    switch (options.sortBy) {
      case "termurah":
        result.sort((a, b) => a.harga - b.harga);
        break;
      case "termahal":
        result.sort((a, b) => b.harga - a.harga);
        break;
      case "rating":
        result.sort((a, b) => b.rating - a.rating);
        break;
      case "terlaris":
      default:
        result.sort((a, b) => b.jumlahUlasan - a.jumlahUlasan);
        break;
    }
  }

  return result;
}
