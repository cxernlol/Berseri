"use server";

import { revalidatePath, updateTag } from "next/cache";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProductImagePath, isAllowedProductImageUrl, productImageBucket } from "@/lib/products/product-image";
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

export type CustomerInput = { id: string; name: string; phone: string; email: string };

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
  updateTag("store-products");
  revalidatePath("/admin");
  revalidatePath("/admin/produk");
  revalidatePath("/");
  revalidatePath("/katalog");
  revalidatePath("/katalog/[slug]", "page");
}

export async function saveProductStock(id: string, quantity: number): Promise<AdminActionResult> {
  if (!id || !Number.isInteger(quantity) || quantity < 0 || quantity > 999_999) {
    return { success: false, message: "Jumlah stok harus berupa angka antara 0 dan 999.999." };
  }
  try {
    const db = await getAdminDb();
    const { data, error } = await db.from("products")
      .update({ stock_quantity: quantity, stock_tracked: true, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) return { success: false, message: "Stok gagal diperbarui di Supabase." };
    invalidateStorefront();
    return { success: true, message: "Stok tersimpan dan katalog sudah diperbarui." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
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
    if (!isAllowedProductImageUrl(imageUrl, url) || input.harga < 0 || !Number.isInteger(input.harga) || input.stockQuantity < 0 || !Number.isInteger(input.stockQuantity)) {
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

export async function deleteProduct(id: string): Promise<AdminActionResult> {
  if (!id) return { success: false, message: "Produk tidak ditemukan." };
  try {
    const db = await getAdminDb();
    const { data: imageUrl, error } = await db.rpc("admin_delete_product", { p_product_id: id });
    if (error) {
      return {
        success: false,
        message: error.message.includes("pesanan aktif")
          ? "Produk masih digunakan pesanan yang sedang diproses. Selesaikan pesanan atau nonaktifkan produk."
          : "Produk gagal dihapus.",
      };
    }
    if (typeof imageUrl !== "string") return { success: false, message: "Produk tidak ditemukan." };

    invalidateStorefront();
    const imagePath = getProductImagePath(imageUrl);
    if (imagePath) {
      try {
        const { error: storageError } = await db.storage.from(productImageBucket).remove([imagePath]);
        if (storageError) return { success: true, message: "Produk dihapus, tetapi foto belum terhapus dari penyimpanan." };
      } catch {
        return { success: true, message: "Produk dihapus, tetapi foto belum terhapus dari penyimpanan." };
      }
    }
    return { success: true, message: "Produk berhasil dihapus." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function saveCustomer(input: CustomerInput): Promise<AdminActionResult> {
  try {
    const name = input.name.trim();
    const phone = input.phone.trim();
    const normalizedPhone = phone.replace(/\D/g, "");
    const email = input.email.trim().toLowerCase();
    if (name.length < 2 || name.length > 120 || normalizedPhone.length < 8 || normalizedPhone.length > 20) {
      return { success: false, message: "Nama atau nomor telepon pelanggan tidak valid." };
    }
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      return { success: false, message: "Alamat email pelanggan tidak valid." };
    }
    const db = await getAdminDb();
    const { error } = await db.from("customers").update({
      full_name: name,
      phone,
      phone_normalized: normalizedPhone,
      email: email || null,
      updated_at: new Date().toISOString(),
    }).eq("id", input.id);
    if (error) return { success: false, message: error.code === "23505" ? "Nomor telepon sudah digunakan pelanggan lain." : "Profil pelanggan gagal diperbarui." };
    revalidatePath("/admin/pelanggan");
    revalidatePath("/admin/pesanan");
    return { success: true, message: "Profil pelanggan diperbarui." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function updateOrderStatus(id: string, status: string): Promise<AdminActionResult> {
  try {
    const db = await getAdminDb();
    const { error } = await db.rpc("admin_update_order_status", { p_order_id: id, p_status: status });
    if (error) return { success: false, message: error.message.includes("Stok") ? error.message : "Status pesanan gagal diperbarui." };
    invalidateStorefront();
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
