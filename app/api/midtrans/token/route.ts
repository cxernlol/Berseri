import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMidtransTimestamp, getMidtransConfig, MIDTRANS_ENABLED_PAYMENTS, MIDTRANS_PAYMENT_EXPIRY_MINUTES, parseMidtransExpiryTime } from "@/lib/midtrans";
import { isOrderToken } from "@/lib/order-access";
import { readJson } from "@/lib/read-json";
import { enforceRateLimits, getClientIp } from "@/lib/rate-limit";

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

export async function POST(request: Request) {
  const { serverKey, snapApiUrl } = getMidtransConfig();
  if (!serverKey) return fail("Midtrans belum dikonfigurasi.", 503);

  const ipLimited = await enforceRateLimits([
    { bucket: "midtrans:token:ip", subject: getClientIp(request), limit: 20, windowSeconds: 600 },
  ]);
  if (ipLimited) return ipLimited;

  let orderNumber = "";
  let orderId = "";
  try {
    const body = (await readJson(request)) as { orderNumber?: unknown; orderId?: unknown } | null;
    if (typeof body?.orderNumber === "string") orderNumber = body.orderNumber.trim();
    if (isOrderToken(body?.orderId)) orderId = body.orderId;
  } catch {
    return fail("Permintaan tidak valid.", 400);
  }
  if (!orderNumber || orderNumber.length > 64 || !orderId) return fail("Pesanan tidak valid.", 400);

  const orderLimited = await enforceRateLimits([
    { bucket: "midtrans:token:order", subject: `${orderNumber}:${orderId}`, limit: 10, windowSeconds: 600 },
  ]);
  if (orderLimited) return orderLimited;

  const { data: order, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("order_number, total_amount, payment_status, payment_method, payment_expires_at, customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot")
    .eq("order_number", orderNumber)
    .eq("id", orderId)
    .maybeSingle();

  if (error) return fail("Gagal memuat data pesanan.", 503);
  if (!order) return fail("Pesanan tidak ditemukan.", 404);
  if (order.payment_status !== "unpaid") return fail("Pesanan sudah diproses pembayarannya.", 400);
  if (!order.payment_expires_at || new Date(order.payment_expires_at).getTime() <= Date.now()) return fail("Batas pembayaran telah berakhir.", 400);
  if (order.payment_method !== "transfer_bank" && order.payment_method !== "qris") return fail("Metode pembayaran tidak menggunakan pembayaran online.", 400);
  const customer = { full_name: order.customer_name_snapshot, phone: order.customer_phone_snapshot, email: order.customer_email_snapshot };
  const enabledPayments = MIDTRANS_ENABLED_PAYMENTS[order.payment_method];
  const origin = "https://www.kembangberseri.my.id";
  const expiryStart = new Date();
  const expiryAt = new Date(expiryStart.getTime() + MIDTRANS_PAYMENT_EXPIRY_MINUTES * 60_000).toISOString();

  const midtransRes = await fetch(snapApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: order.order_number,
        gross_amount: order.total_amount,
      },
      expiry: {
        start_time: formatMidtransTimestamp(expiryStart),
        duration: MIDTRANS_PAYMENT_EXPIRY_MINUTES,
        unit: "minutes",
      },
      ...(origin ? { callbacks: { finish: `${origin}/checkout/selesai` } } : {}),
      ...(enabledPayments ? { enabled_payments: enabledPayments } : {}),
      ...(customer
        ? {
            customer_details: {
              first_name: customer.full_name,
              phone: customer.phone,
              ...(customer.email ? { email: customer.email } : {}),
            },
          }
        : {}),
    }),
  });

  const payload = (await midtransRes.json().catch(() => null)) as
    | { token?: string; redirect_url?: string; expiry_time?: string; error_messages?: string[] }
    | null;

  if (!midtransRes.ok || !payload?.token) {
    const msg = payload?.error_messages?.[0] || "Gagal membuat transaksi Midtrans.";
    return fail(msg, 502);
  }

  const confirmedExpiryAt = parseMidtransExpiryTime(payload.expiry_time) ?? expiryAt;
  await createSupabaseAdminClient().from("orders")
    .update({ payment_expires_at: confirmedExpiryAt, updated_at: new Date().toISOString() })
    .eq("order_number", order.order_number);

  return NextResponse.json({ token: payload.token, redirectUrl: payload.redirect_url ?? null, expiryAt: confirmedExpiryAt });
}
