import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getMidtransConfig, isMidtransPaid, midtransAuthHeader } from "@/lib/midtrans";
import { sendOrderInvoice } from "@/lib/invoice-email";
import { isOrderToken } from "@/lib/order-access";
import { enforceRateLimits, getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const { serverKey, coreApiUrl } = getMidtransConfig();
  if (!serverKey) return NextResponse.json({ error: "Midtrans belum dikonfigurasi." }, { status: 503 });

  const orderNumber = new URL(request.url).searchParams.get("orderNumber")?.trim() ?? "";
  const orderId = request.headers.get("x-order-token");
  if (!orderNumber || orderNumber.length > 64 || !isOrderToken(orderId)) {
    return NextResponse.json({ error: "Nomor pesanan tidak valid." }, { status: 400 });
  }

  const limited = await enforceRateLimits([
    { bucket: "midtrans:status:ip", subject: getClientIp(request), limit: 120, windowSeconds: 300 },
    { bucket: "midtrans:status:order", subject: `${orderNumber}:${orderId}`, limit: 60, windowSeconds: 300 },
  ]);
  if (limited) return limited;

  const db = createSupabaseAdminClient();
  const { data: order, error } = await db
    .from("orders")
    .select("id, status, payment_status")
    .eq("order_number", orderNumber)
    .eq("id", orderId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Gagal memuat pesanan." }, { status: 503 });
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });

  if (order.payment_status === "paid") {
    await sendOrderInvoice(order.id);
    return NextResponse.json({ paid: true, requiresReview: order.status === "cancelled", transactionStatus: "settlement" });
  }

  const res = await fetch(`${coreApiUrl}/${encodeURIComponent(orderNumber)}/status`, {
    headers: { Accept: "application/json", Authorization: midtransAuthHeader(serverKey) },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!res || !res.ok) {
    if (order.payment_status === "failed") return NextResponse.json({ paid: false, failed: true, transactionStatus: "expire" });
    return NextResponse.json({ error: "Status pembayaran belum tersedia." }, { status: 503 });
  }
  const data = (await res.json().catch(() => null)) as
    | { transaction_status?: string; fraud_status?: string }
    | null;

  const paid = isMidtransPaid(data?.transaction_status, data?.fraud_status);
  if (paid) {
    const { error: updateError } = await db.rpc("admin_apply_midtrans_payment_status", { p_order_id: order.id, p_payment_status: "paid" });
    if (updateError) return NextResponse.json({ error: "Gagal memperbarui status pembayaran." }, { status: 503 });
    revalidateTag("store-products", { expire: 0 });
    await sendOrderInvoice(order.id);
  } else if (["deny", "cancel", "expire", "failure"].includes(data?.transaction_status ?? "")) {
    const { error: updateError } = await db.rpc("admin_apply_midtrans_payment_status", { p_order_id: order.id, p_payment_status: "failed" });
    if (updateError) return NextResponse.json({ error: "Gagal memperbarui status pembayaran." }, { status: 503 });
    revalidateTag("store-products", { expire: 0 });
  }

  return NextResponse.json({ paid, requiresReview: paid && order.status === "cancelled", failed: ["deny", "cancel", "expire", "failure"].includes(data?.transaction_status ?? ""), transactionStatus: data?.transaction_status ?? "pending" });
}
