import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Product } from "@/types";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  categories: Product["kategori"];
  price: number;
  original_price: number | null;
  rating: number;
  review_count: number;
  label: string | null;
  image_url: string;
  description: string;
  flower_meaning: string | null;
  package_contents: string[];
  customization_options: string[];
  reviews: Product["ulasan"];
  stock_quantity: number;
  stock_tracked: boolean;
};

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    nama: row.name,
    kategori: row.categories,
    harga: row.price,
    hargaAsli: row.original_price ?? undefined,
    rating: Number(row.rating),
    jumlahUlasan: row.review_count,
    label: row.label ?? undefined,
    gambar: row.image_url,
    deskripsi: row.description,
    maknaBunga: row.flower_meaning ?? undefined,
    isiPaket: row.package_contents,
    pilihanKustomisasi: row.customization_options,
    ulasan: row.reviews ?? [],
    stockQuantity: row.stock_quantity,
    stockTracked: row.stock_tracked,
  };
}

export async function getAllProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("store-products");

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } }
  );
  const { data, error } = await supabase
    .from("products")
    .select("id, slug, name, categories, price, original_price, rating, review_count, label, image_url, description, flower_meaning, package_contents, customization_options, reviews, stock_quantity, stock_tracked")
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Supabase product catalog could not be loaded.", error.message);
    throw new Error("Katalog produk gagal dimuat dari Supabase.");
  }

  return (data as ProductRow[]).map(toProduct);
}

export type CatalogPage = {
  products: Product[];
  count: number;
  page: number;
  pageSize: number;
};

export async function getCatalogPage(options: {
  query?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "terlaris" | "termurah" | "termahal" | "rating";
  page?: number;
  pageSize?: number;
}): Promise<CatalogPage> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } }
  );
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(48, Math.max(8, options.pageSize ?? 24));
  const offset = (page - 1) * pageSize;
  if (options.query?.trim()) {
    const { data, error } = await supabase.rpc("search_products_ranked", {
      p_query: options.query.trim(),
      p_category: options.category ?? "Semua",
      p_min_price: options.minPrice ?? null,
      p_max_price: options.maxPrice ?? null,
      p_sort: options.sortBy ?? "terlaris",
      p_limit: pageSize,
      p_offset: offset,
    });
    if (error) throw error;
    const result = data as { count?: number; products?: ProductRow[] } | null;
    return {
      products: (result?.products ?? []).map(toProduct),
      count: result?.count ?? 0,
      page,
      pageSize,
    };
  }
  let query = supabase.from("products")
    .select("id, slug, name, categories, price, original_price, rating, review_count, label, image_url, description, flower_meaning, package_contents, customization_options, reviews, stock_quantity, stock_tracked", { count: "exact" })
    .eq("is_active", true);
  if (options.category && options.category !== "Semua") query = query.contains("categories", [options.category]);
  if (options.minPrice) query = query.gte("price", options.minPrice);
  if (options.maxPrice) query = query.lte("price", options.maxPrice);
  if (options.sortBy === "termurah") query = query.order("price", { ascending: true });
  else if (options.sortBy === "termahal") query = query.order("price", { ascending: false });
  else if (options.sortBy === "rating") query = query.order("rating", { ascending: false });
  else query = query.order("review_count", { ascending: false });
  query = query.order("id", { ascending: true }).range(offset, offset + pageSize - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  return {
    products: (data as ProductRow[]).map(toProduct),
    count: count ?? 0,
    page,
    pageSize,
  };
}
