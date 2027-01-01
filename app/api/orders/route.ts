import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readJson } from "@/lib/read-json";
import { isOrderToken } from "@/lib/order-access";
import { reconcileExpiredOrders } from "@/lib/payment-reconciliation";
import { enforceRateLimits, getClientIp } from "@/lib/rate-limit";

type OrderRequest = {
  attemptId?: string;
  channel?: "checkout" | "whatsapp";
  form?: Record<string, unknown>;
  discountCode?: string | null;
  items?: Array<{
    productId: string;
    quantity: number;
    note?: string;
    customizations?: Record<string, unknown>;
  }>;
};

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 64_000) {
    return fail("Permintaan pesanan terlalu besar.", 413);
  }

  const limited = await enforceRateLimits([
    { bucket: "orders:create", subject: getClientIp(request), limit: 10, windowSeconds: 600 },
  ]);
  if (limited) return limited;

  let body: OrderRequest;
  try {
    const parsed = await readJson(request);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("Data pesanan tidak valid.", 400);
    body = parsed as OrderRequest;
  } catch {
    return fail("Data pesanan tidak valid.", 400);
  }

  const form = body.form;
  const items = body.items;
  const channel = body.channel;
  if (!isOrderToken(body.attemptId) || !form || !Array.isArray(items) || !items.length || items.length > 50 || channel !== "checkout") {
    return fail("Data pesanan tidak lengkap.", 400);
  }
  if (form.metodePembayaran !== "transfer_bank" && form.metodePembayaran !== "qris") {
    return fail("Metode pembayaran tidak valid.", 400);
  }

  const name = typeof form.namaLengkap === "string" ? form.namaLengkap.trim() : "";
  const phone = typeof form.nomorWhatsapp === "string" ? form.nomorWhatsapp.trim() : "";
  const email = typeof form.email === "string" && form.email.trim() ? form.email.trim() : null;
  const address = typeof form.alamatLengkap === "string" ? form.alamatLengkap.trim() : "";
  if (name.length < 2 || name.length > 120 || phone.length > 30 || phone.replace(/\D/g, "").length < 8) {
    return fail("Nama dan nomor WhatsApp wajib diisi dengan benar.", 400);
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return fail("Alamat email tidak valid.", 400);
  }
  if (address.length > 500 || (channel === "checkout" && !address)) {
    return fail("Alamat pengiriman wajib diisi.", 400);
  }
  if (typeof form.tanggalPengiriman === "string" && form.tanggalPengiriman) {
    const date = new Date(`${form.tanggalPengiriman}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== form.tanggalPengiriman) return fail("Tanggal pengiriman tidak valid.", 400);
  }
  if (items.some((item) => !item || typeof item.productId !== "string" || item.productId.length > 100 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)) {
    return fail("Daftar produk atau jumlahnya tidak valid.", 400);
  }

  const sessionClient = await createSupabaseServerClient();
  const { data: { user } } = await sessionClient.auth.getUser();
  const db = createSupabaseAdminClient();
  const orderArgs = {
    p_attempt_id: body.attemptId,
    p_user_id: user?.id ?? null,
    p_customer_name: name,
    p_phone: phone,
    p_email: user?.email ?? email,
    p_delivery_address: address || null,
    p_delivery_city: typeof form.kota === "string"
      ? (typeof form.kabupaten === "string" && form.kabupaten.trim()
        ? `${form.kabupaten.trim()}, ${form.kota.trim()}`
        : form.kota.trim()).slice(0, 120) || null
      : null,
    p_delivery_postal_code: typeof form.kodePos === "string" ? form.kodePos.trim().slice(0, 20) || null : null,
    p_delivery_date: typeof form.tanggalPengiriman === "string" && form.tanggalPengiriman ? form.tanggalPengiriman : null,
    p_delivery_time: typeof form.waktuPengiriman === "string" ? form.waktuPengiriman.trim().slice(0, 80) || null : null,
    p_payment_method: typeof form.metodePembayaran === "string" ? form.metodePembayaran : "",
    p_notes: typeof form.catatanPesanan === "string" ? form.catatanPesanan.trim().slice(0, 1000) : null,
    p_discount_code: typeof body.discountCode === "string" ? body.discountCode.trim().slice(0, 40) || null : null,
    p_items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      note: typeof item.note === "string" ? item.note.slice(0, 500) : null,
      customizations: item.customizations && typeof item.customizations === "object" ? item.customizations : {},
    })),
  };
  let { data, error } = await db.rpc("create_store_order_once", orderArgs);
  if (error && /stok produk.*tidak mencukupi/i.test(error.message)) {
    try {
      await reconcileExpiredOrders(5);
      ({ data, error } = await db.rpc("create_store_order_once", orderArgs));
    } catch {
      // Keep the original stock error if the gateway is unavailable.
    }
  }

  if (error) {
    const knownInputError = /tidak valid|tidak ditemukan|tidak mencukupi|tidak aktif|stok produk|sudah digunakan/i.test(error.message);
    return fail(knownInputError ? error.message : "Pesanan gagal disimpan. Silakan coba lagi.", knownInputError ? 400 : 503);
  }
  revalidateTag("store-products", { expire: 0 });
  return NextResponse.json(data, { status: 201 });
}
