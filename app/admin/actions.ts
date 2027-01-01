"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getAdminContext, getAdminDb } from "@/lib/auth/admin";
import { isDeveloperEmail } from "@/lib/auth/developer";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProductImagePath, isAllowedProductImageUrl, productImageBucket } from "@/lib/products/product-image";
import { collectSiteImageUrls, defaultSiteContent, normalizeSiteContent, validateSiteContentInput, type SiteContent } from "@/lib/site-content";
import { getSiteAssetPath, isValidSiteAssetPath, siteAssetBucket } from "@/lib/site-assets";
import { isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";
import type { ProductCategory } from "@/types";
import { sendOrderInvoice } from "@/lib/invoice-email";

export type AdminActionResult = { success: boolean; message: string };

export async function registerStagedSiteAsset(path: string): Promise<AdminActionResult> {
  if (!isValidSiteAssetPath(path)) return { success: false, message: "Path foto tidak valid." };
  try {
    const db = await getAdminDb();
    const { error } = await db.from("site_asset_uploads").upsert({ path, created_at: new Date().toISOString() }, { onConflict: "path" });
    return error ? { success: false, message: "Foto berhasil diunggah, tetapi belum dapat ditandai untuk cleanup." } : { success: true, message: "Foto ditandai untuk cleanup." };
  } catch {
    return { success: false, message: "Foto berhasil diunggah, tetapi belum dapat ditandai untuk cleanup." };
  }
}

export async function discardStagedSiteAsset(path: string): Promise<AdminActionResult> {
  if (!isValidSiteAssetPath(path)) return { success: false, message: "Path foto tidak valid." };
  try {
    const db = await getAdminDb();
    const { error: storageError } = await db.storage.from(siteAssetBucket).remove([path]);
    if (storageError) return { success: false, message: "Foto staged belum dapat dibersihkan." };
    const { error: deleteError } = await db.from("site_asset_uploads").delete().eq("path", path);
    if (deleteError) return { success: false, message: "Foto staged dihapus, tetapi tracking cleanup belum dapat dibersihkan." };
    return { success: true, message: "Foto staged dibersihkan." };
  } catch {
    return { success: false, message: "Foto staged belum dapat dibersihkan." };
  }
}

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

async function canCurrentUserManageAdminRoles(db: ReturnType<typeof createSupabaseAdminClient>) {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return false;
  const { data, error } = await db.from("admin_users").select("is_primary_admin").eq("email", user.email.trim().toLowerCase()).maybeSingle();
  if (error) throw error;
  return Boolean(data && (data.is_primary_admin || isDeveloperEmail(user.email)));
}

async function isCurrentDeveloper(db: ReturnType<typeof createSupabaseAdminClient>) {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user?.email_confirmed_at || !isDeveloperEmail(user.email)) return false;
  const { data, error } = await db.from("admin_users").select("email").eq("email", user.email!.trim().toLowerCase()).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

function invalidateStorefront() {
  updateTag("store-products");
  revalidatePath("/admin");
  revalidatePath("/admin/produk");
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
    if (name.length < 2 || name.length > 120) {
      return { success: false, message: "Nama produk harus 2–120 karakter." };
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return { success: false, message: "Slug URL tidak valid." };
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
          rating: 0,
          review_count: 0,
          reviews: [],
          is_active: true,
        });
    const { data: saved, error } = await query.select("id, image_url").single();
    if (error) return { success: false, message: error.code === "23505" ? "Slug produk sudah digunakan." : "Produk gagal disimpan." };
    if (saved.image_url !== imageUrl) return { success: false, message: "URL foto produk gagal disinkronkan." };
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
    const { data: imageUrl, error: deleteError } = await db.rpc("admin_delete_product", { p_product_id: id });
    if (deleteError) return { success: false, message: deleteError.message.includes("pesanan aktif")
      ? "Produk masih digunakan pesanan aktif. Selesaikan pesanan atau nonaktifkan produk."
      : "Produk gagal dihapus." };
    if (imageUrl == null) return { success: false, message: "Produk tidak ditemukan." };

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

export async function deleteCustomerAccount(id: string): Promise<AdminActionResult> {
  if (!id) return { success: false, message: "Pelanggan tidak ditemukan." };
  try {
    const db = await getAdminDb();
    const { data: authResult, error: authLookupError } = await db.auth.admin.getUserById(id);
    if (authLookupError || !authResult.user?.email) return { success: false, message: "Akun pelanggan tidak ditemukan." };
    if (isDeveloperEmail(authResult.user.email)) return { success: false, message: "Akun developer tidak dapat dihapus." };
    const { data: targetRole, error: roleError } = await db.from("admin_users").select("is_primary_admin").eq("email", authResult.user.email.trim().toLowerCase()).maybeSingle();
    if (roleError) return { success: false, message: "Role pengguna gagal dimuat." };
    if (targetRole?.is_primary_admin) return { success: false, message: "Admin utama tidak dapat dihapus." };
    if (targetRole && !(await canCurrentUserManageAdminRoles(db))) return { success: false, message: "Admin tidak dapat menghapus akun admin lain." };
    const { data: customers, error: customerLookupError } = await db.from("customers").select("id").eq("auth_user_id", id);
    if (customerLookupError) return { success: false, message: "Data pelanggan gagal dimuat." };
    const { error: authError } = await db.auth.admin.deleteUser(id);
    if (authError) return { success: false, message: "Akun login pelanggan gagal dihapus." };
    if (customers.length) {
      const { error: deleteError } = await db.from("customers").delete().in("id", customers.map((customer) => customer.id));
      if (deleteError) return { success: false, message: "Akun login sudah dihapus, tetapi data kontak belum berhasil dihapus." };
    }
    if (targetRole) {
      const { error: roleDeleteError } = await db.from("admin_users").delete().eq("email", authResult.user.email.trim().toLowerCase()).eq("is_primary_admin", false);
      if (roleDeleteError) return { success: false, message: "Akun dihapus, tetapi role admin belum berhasil dibersihkan." };
    }
    revalidatePath("/admin/pelanggan");
    revalidatePath("/admin");
    return { success: true, message: "Akun dan data pelanggan berhasil dihapus." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function setCustomerAdminRole(id: string, makeAdmin: boolean): Promise<AdminActionResult> {
  if (!id) return { success: false, message: "Pengguna tidak ditemukan." };
  try {
    const db = await getAdminDb();
    if (!(await canCurrentUserManageAdminRoles(db))) return { success: false, message: "Hanya admin utama atau developer yang dapat mengubah role admin." };
    const { data: userResult, error: userError } = await db.auth.admin.getUserById(id);
    if (userError || !userResult.user?.email) return { success: false, message: "Akun pengguna tidak ditemukan." };
    const email = userResult.user.email.trim().toLowerCase();
    if (isDeveloperEmail(email)) return { success: false, message: "Role developer tidak dapat diubah." };
    const { data: targetRole, error: roleError } = await db.from("admin_users").select("is_primary_admin").eq("email", email).maybeSingle();
    if (roleError) return { success: false, message: "Role pengguna gagal dimuat." };
    if (targetRole?.is_primary_admin) {
      if (!(await isCurrentDeveloper(db))) return { success: false, message: "Hanya Developer yang dapat menurunkan admin utama." };
      const query = makeAdmin ? db.from("admin_users").update({ is_primary_admin: false }) : db.from("admin_users").delete();
      const { data, error } = await query.eq("email", email).eq("is_primary_admin", true).select("email").maybeSingle();
      if (error || !data) return { success: false, message: "Role admin utama gagal diperbarui." };
      revalidatePath("/admin/pelanggan");
      revalidatePath("/admin");
      return { success: true, message: makeAdmin ? "Admin utama berhasil diturunkan menjadi admin." : "Admin utama berhasil diturunkan menjadi pengguna." };
    }

    if (makeAdmin) {
      const { error } = await db.from("admin_users").upsert({ email }, { onConflict: "email", ignoreDuplicates: true });
      if (error) return { success: false, message: "Role admin gagal diberikan." };
    } else if (targetRole) {
      const { error } = await db.from("admin_users").delete().eq("email", email).eq("is_primary_admin", false);
      if (error) return { success: false, message: "Role admin gagal dihapus." };
    }
    revalidatePath("/admin/pelanggan");
    revalidatePath("/admin");
    return { success: true, message: makeAdmin ? "Akses admin diberikan." : "Akses admin dihapus." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function loadAdminCustomerCRMDetail(
  customerRecordId: string | null,
  guestKey: string | null,
  page = 1,
  pageSize = 50
) {
  const db = await getAdminDb();
  const safePage = Math.max(1, page);
  const safePageSize = Math.min(50, Math.max(10, pageSize));
  const offset = (safePage - 1) * safePageSize;
  let data: { order_number: string; status: string; payment_status: string; total_amount: number; created_at: string }[] = [];
  let count = 0;
  if (customerRecordId) {
    const result = await db.from("orders")
      .select("order_number, status, payment_status, total_amount, created_at", { count: "exact" })
      .eq("customer_id", customerRecordId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + safePageSize - 1);
    if (result.error) throw result.error;
    data = result.data ?? [];
    count = result.count ?? 0;
  } else {
    const [result, countResult] = await Promise.all([
      db.rpc("admin_get_guest_crm_orders", {
        p_guest_key: guestKey ?? "",
        p_page: safePage,
        p_page_size: safePageSize,
      }),
      db.rpc("admin_get_guest_crm_count", { p_guest_key: guestKey ?? "" }),
    ]);
    if (result.error) throw result.error;
    if (countResult.error) throw countResult.error;
    data = (result.data ?? []).map((row: { order_number: string; status: string; payment_status: string; total_amount: number; created_at: string }) => ({
      order_number: row.order_number,
      status: row.status,
      payment_status: row.payment_status,
      total_amount: row.total_amount,
      created_at: row.created_at,
    }));
    count = Number(countResult.data ?? 0);
  }
  return {
    orders: (data ?? []).map((order) => ({
      orderNumber: order.order_number,
      status: order.status,
      paymentStatus: order.payment_status,
      total: order.total_amount,
      createdAt: order.created_at,
    })),
    totalSpent: data.reduce((sum, order) => sum + (order.payment_status === "paid" && order.status !== "cancelled" ? order.total_amount : 0), 0),
    lastOrderAt: data?.[0]?.created_at ?? null,
    count,
    page: safePage,
    pageSize: safePageSize,
  };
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

export async function updatePaymentStatus(id: string, status: "unpaid" | "paid", reason: string): Promise<AdminActionResult> {
  if (typeof reason !== "string") return { success: false, message: "Alasan perubahan status wajib diisi (3-300 karakter)." };
  const trimmedReason = reason.trim();
  if (trimmedReason.length < 3 || trimmedReason.length > 300) {
    return { success: false, message: "Alasan perubahan status wajib diisi (3-300 karakter)." };
  }
  try {
    const { db, email } = await getAdminContext();
    const { error } = await db.rpc("admin_update_payment_status", {
      p_order_id: id,
      p_status: status,
      p_admin_email: email,
      p_reason: trimmedReason,
    });
    if (error) return { success: false, message: "Status pembayaran gagal diperbarui." };
    if (status === "paid") await sendOrderInvoice(id);
    revalidatePath("/admin");
    revalidatePath("/dashboard");
    return { success: true, message: "Status pembayaran diperbarui." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function saveSiteContent(input: SiteContent): Promise<AdminActionResult> {
  const validation = validateSiteContentInput(input);
  if (!validation.ok) return { success: false, message: validation.message };
  try {
    const db = await getAdminDb();
    const { data: existing, error: existingError } = await db.from("site_content")
      .select("hero_slides, about_story_image, about_story_alt, about_gallery")
      .eq("id", "main")
      .maybeSingle();
    if (existingError) return { success: false, message: "Konten situs gagal dimuat." };
    const previous = existing
      ? normalizeSiteContent({
          heroSlides: existing.hero_slides,
          aboutStoryImage: existing.about_story_image,
          aboutStoryAlt: existing.about_story_alt,
          aboutGallery: existing.about_gallery,
        })
      : normalizeSiteContent(defaultSiteContent);
    const { content } = validation;
    const { error } = await db.from("site_content").upsert({
      id: "main",
      hero_slides: content.heroSlides,
      about_story_image: content.aboutStoryImage,
      about_story_alt: content.aboutStoryAlt,
      about_gallery: content.aboutGallery,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (error) return { success: false, message: "Konten situs gagal disimpan." };

    updateTag("site-content");
    revalidatePath("/");
    revalidatePath("/tentang");
    revalidatePath("/admin/konten");

    const { data: latest, error: latestError } = await db.from("site_content")
      .select("hero_slides, about_story_image, about_story_alt, about_gallery")
      .eq("id", "main")
      .maybeSingle();
    if (latestError) return { success: true, message: "Konten situs berhasil disimpan, tetapi cleanup foto lama belum dapat diperiksa." };
    const latestContent = latest
      ? normalizeSiteContent({
          heroSlides: latest.hero_slides,
          aboutStoryImage: latest.about_story_image,
          aboutStoryAlt: latest.about_story_alt,
          aboutGallery: latest.about_gallery,
        })
      : normalizeSiteContent(defaultSiteContent);
    const usedAssetPaths = new Set(collectSiteImageUrls(latestContent).map(getSiteAssetPath).filter((path): path is string => Boolean(path)));
    const unusedAssetPaths = [...new Set(collectSiteImageUrls(previous).map(getSiteAssetPath).filter((path): path is string => Boolean(path)))]
      .filter((path) => !usedAssetPaths.has(path));
    if (unusedAssetPaths.length) {
      try {
        const { error: storageError } = await db.storage.from(siteAssetBucket).remove(unusedAssetPaths);
        if (storageError) return { success: true, message: "Konten situs berhasil disimpan, tetapi foto lama belum terhapus dari penyimpanan." };
      } catch {
        return { success: true, message: "Konten situs berhasil disimpan, tetapi foto lama belum terhapus dari penyimpanan." };
      }
    }
    const { error: trackingError } = await db.from("site_asset_uploads").delete().in("path", [...usedAssetPaths]);
    if (trackingError) return { success: true, message: "Konten situs berhasil disimpan, tetapi tracking foto belum dapat dibersihkan." };
    return { success: true, message: "Konten situs berhasil disimpan." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}

export async function updateTrackingNumber(id: string, trackingNumber: string): Promise<AdminActionResult> {
  const value = normalizeTrackingNumber(trackingNumber);
  if (value && !isValidTrackingNumber(value)) return { success: false, message: "Nomor resi maksimal 100 karakter tanpa karakter kontrol." };
  try {
    const db = await getAdminDb();
    const { error } = await db.from("orders").update({ tracking_number: value || null }).eq("id", id);
    if (error) return { success: false, message: "Nomor resi gagal disimpan." };
    revalidatePath("/admin/pesanan");
    revalidatePath("/dashboard/pesanan");
    return { success: true, message: value ? "Nomor resi disimpan." : "Nomor resi dihapus." };
  } catch {
    return { success: false, message: "Akses admin atau koneksi database tidak tersedia." };
  }
}
