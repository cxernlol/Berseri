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
