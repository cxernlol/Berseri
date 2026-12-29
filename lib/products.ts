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

export function filterAndSortProducts(
  products: Product[],
  options: FilterOptions
): Product[] {
  let result = [...products];

  if (options.query && options.query.trim() !== "") {
    const q = options.query.toLowerCase().trim();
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
      ].some((value) => value.toLocaleLowerCase().includes(q))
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
