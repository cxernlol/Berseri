import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getMidtransConfig, midtransAuthHeader, MIDTRANS_PAYMENT_EXPIRY_MINUTES, parseMidtransExpiryTime } from "@/lib/midtrans";
import { isOrderToken } from "@/lib/order-access";
import { readJson } from "@/lib/read-json";
import { enforceRateLimits, getClientIp } from "@/lib/rate-limit";

const ALLOWED_BANKS = new Set(["bca", "bni", "bri", "permata"]);
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

type ChargeResponse = {
  status_code?: string;
  status_message?: string;
  payment_type?: string;
  va_numbers?: Array<{ bank?: string; va_number?: string }>;
  permata_va_number?: string;
  actions?: Array<{ name?: string; url?: string }>;
  expiry_time?: string;
};

export async function POST(request: Request) {
  const { serverKey, coreApiUrl } = getMidtransConfig();
  if (!serverKey) return fail("Midtrans belum dikonfigurasi.", 503);

  const ipLimited = await enforceRateLimits([
    { bucket: "midtrans:charge:ip", subject: getClientIp(request), limit: 20, windowSeconds: 600 },
  ]);
  if (ipLimited) return ipLimited;

  let orderNumber = "";
  let orderId = "";
  let bank = "bca";
  try {
    const body = (await readJson(request)) as { orderNumber?: unknown; orderId?: unknown; bank?: unknown } | null;
    if (typeof body?.orderNumber === "string") orderNumber = body.orderNumber.trim();
    if (isOrderToken(body?.orderId)) orderId = body.orderId;
    if (typeof body?.bank === "string" && ALLOWED_BANKS.has(body.bank.toLowerCase())) {
      bank = body.bank.toLowerCase();
    }
  } catch {
    return fail("Permintaan tidak valid.", 400);
  }
  if (!orderNumber || orderNumber.length > 64 || !orderId) return fail("Pesanan tidak valid.", 400);

  const orderLimited = await enforceRateLimits([
    { bucket: "midtrans:charge:order", subject: `${orderNumber}:${orderId}`, limit: 10, windowSeconds: 600 },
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
  if (order.payment_method !== "transfer_bank" && order.payment_method !== "qris") {
    return fail("Metode pembayaran ini tidak menggunakan Core API.", 400);
  }

  const customer = {
    full_name: order.customer_name_snapshot,
    phone: order.customer_phone_snapshot,
    email: order.customer_email_snapshot,
  };
  const chargeBody = {
    payment_type: order.payment_method === "qris" ? "qris" : "bank_transfer",
    transaction_details: {
      order_id: order.order_number,
      gross_amount: order.total_amount,
    },
    custom_expiry: { expiry_duration: MIDTRANS_PAYMENT_EXPIRY_MINUTES, unit: "minute" },
    ...(order.payment_method === "transfer_bank" ? { bank_transfer: { bank } } : {}),
    ...(customer
      ? {
          customer_details: {
            first_name: customer.full_name,
            phone: customer.phone,
            ...(customer.email ? { email: customer.email } : {}),
          },
        }
      : {}),
  };

  const res = await fetch(`${coreApiUrl}/charge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: midtransAuthHeader(serverKey),
    },
    body: JSON.stringify(chargeBody),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!res) return fail("Koneksi pembayaran terputus. Muat ulang instruksi atau periksa status pembayaran.", 503);

  let data = (await res.json().catch(() => null)) as ChargeResponse | null;
  let statusCode = Number(data?.status_code ?? res.status);
  if (statusCode === 406 || /duplicate|already.*exist/i.test(data?.status_message ?? "")) {
    const existing = await fetch(`${coreApiUrl}/${encodeURIComponent(order.order_number)}/status`, {
      headers: { Accept: "application/json", Authorization: midtransAuthHeader(serverKey) },
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);
    if (existing?.ok) {
      data = (await existing.json().catch(() => null)) as ChargeResponse | null;
      statusCode = Number(data?.status_code ?? 200);
    }
  }
  if ((!res.ok && statusCode >= 400) || statusCode >= 400) {
    return fail(data?.status_message || "Gagal membuat transaksi pembayaran.", 502);
  }

  const vaNumber = data?.va_numbers?.[0]?.va_number ?? data?.permata_va_number ?? null;
  const vaBank = data?.va_numbers?.[0]?.bank ?? (data?.permata_va_number ? "permata" : null);
  const qrUrl = data?.actions?.find((a) => a.name === "generate-qr-code")?.url ?? null;
  if (!vaNumber && !qrUrl) return fail("Instruksi belum tersedia. Periksa status pembayaran sebelum mencoba lagi.", 409);
  const expiryAt = parseMidtransExpiryTime(data?.expiry_time)
    ?? new Date(Date.now() + MIDTRANS_PAYMENT_EXPIRY_MINUTES * 60_000).toISOString();
  await createSupabaseAdminClient().from("orders")
    .update({ payment_expires_at: expiryAt, updated_at: new Date().toISOString() })
    .eq("order_number", order.order_number);

  return NextResponse.json({
    orderNumber: order.order_number,
    paymentType: data?.payment_type ?? chargeBody.payment_type,
    bank: vaBank,
    vaNumber,
    qrUrl,
    expiryTime: data?.expiry_time ?? null,
    expiryAt,
  });
}
