"use server";

import { revalidatePath } from "next/cache";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProductCategory } from "@/types";

export type AdminActionResult = { success: boolean; message: string };

export type ProductInput = {
  id?: string;
  slug: string;
  nama: string;
  kategori: string[];
  harga: number;
  hargaAsli: number | null;
  label: string | null;
  gambar: string;
  deskripsi: string;
  maknaBunga: string;
  isiPaket: string[];
  pilihanKustomisasi: string[];
  stockQuantity: number;
  stockTracked: boolean;
};

const categories: ProductCategory[] = ["Anniversary", "Ulang Tahun", "Wisuda", "Pernikahan", "Bela Sungkawa", "Ucapan"];

async function getAdminDb() {
  const session = await createSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user?.email_confirmed_at || !user.email || !(await isAdminEmail(user.email))) {
    throw new Error("Sesi admin tidak valid.");
  }
  return createSupabaseAdminClient();
}

function invalidateStorefront() {
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/katalog/[slug]", "page");
}

export async function saveProduct(input: ProductInput): Promise<AdminActionResult> {
  try {
    const name = input.nama.trim();
    const slug = input.slug.trim().toLowerCase();
    const imageUrl = input.gambar.trim();
    const description = input.deskripsi.trim();
    let url: URL;
    try {
      url = new URL(imageUrl);
    } catch {
      return { success: false, message: "URL gambar tidak valid." };
    }
    if (name.length < 2 || name.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return { success: false, message: "Nama atau slug produk tidak valid." };
    }
    if (url.protocol !== "https:" || url.hostname !== "images.unsplash.com" || input.harga < 0 || !Number.isInteger(input.harga) || input.stockQuantity < 0 || !Number.isInteger(input.stockQuantity)) {
      return { success: false, message: "Harga, stok, atau URL gambar tidak valid." };
    }
    if (input.hargaAsli !== null && (!Number.isInteger(input.hargaAsli) || input.hargaAsli < input.harga)) {
      return { success: false, message: "Harga awal harus sama atau lebih tinggi dari harga jual." };
    }
    const selectedCategories = [...new Set(input.kategori)].filter((category): category is ProductCategory => categories.includes(category as ProductCategory));
    if (!selectedCategories.length || description.length > 3000) {
      return { success: false, message: "Pilih minimal satu kategori dan batasi deskripsi hingga 3.000 karakter." };
    }

    const db = await getAdminDb();
    const fields = {
      slug,
      name,
      categories: selectedCategories,
      price: input.harga,
      original_price: input.hargaAsli,
      label: input.label?.trim().slice(0, 80) || null,
      image_url: imageUrl,
      description,
      flower_meaning: input.maknaBunga.trim() || null,
      package_contents: input.isiPaket.map((item) => item.trim()).filter(Boolean).slice(0, 30),
      customization_options: input.pilihanKustomisasi.map((item) => item.trim()).filter(Boolean).slice(0, 30),
      stock_quantity: input.stockQuantity,
      stock_tracked: input.stockTracked,
      updated_at: new Date().toISOString(),
    };
    const query = input.id
      ? db.from("products").update(fields).eq("id", input.id)
      : db.from("products").insert({
          id: crypto.randomUUID(),
          ...fields,
          rating: 5,
          review_count: 0,
          reviews: [],
          is_active: true,
        });
    const { error } = await query;
    if (error) return { success: false, message: error.code === "23505" ? "Slug produk sudah digunakan." : "Produk gagal disimpan." };
    invalidateStorefront();
    return { success: true, message: "Produk berhasil disimpan." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function setProductActive(id: string, active: boolean): Promise<AdminActionResult> {
  try {
    const db = await getAdminDb();
    const { error } = await db.from("products").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { success: false, message: "Status produk gagal diperbarui." };
    invalidateStorefront();
    return { success: true, message: active ? "Produk diaktifkan." : "Produk dinonaktifkan dan disembunyikan dari katalog." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function updateOrderStatus(id: string, status: string): Promise<AdminActionResult> {
  try {
    const db = await getAdminDb();
    const { error } = await db.rpc("admin_update_order_status", { p_order_id: id, p_status: status });
    if (error) return { success: false, message: error.message.includes("Stok") ? error.message : "Status pesanan gagal diperbarui." };
    revalidatePath("/admin");
    revalidatePath("/dashboard");
    return { success: true, message: "Status pesanan diperbarui." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function updatePaymentStatus(id: string, status: "unpaid" | "paid"): Promise<AdminActionResult> {
  try {
    const db = await getAdminDb();
    const { error } = await db.from("orders").update({ payment_status: status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { success: false, message: "Status pembayaran gagal diperbarui." };
    revalidatePath("/admin");
    revalidatePath("/dashboard");
    return { success: true, message: "Status pembayaran diperbarui." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}
