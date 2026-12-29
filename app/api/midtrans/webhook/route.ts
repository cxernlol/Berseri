import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getMidtransConfig, isMidtransPaid, midtransAuthHeader, verifyMidtransSignature } from "@/lib/midtrans";
import { sendOrderInvoice } from "@/lib/invoice-email";
import { readJson } from "@/lib/read-json";

type MidtransNotification = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
};

export async function POST(request: Request) {
  const { serverKey, coreApiUrl } = getMidtransConfig();
  if (!serverKey) return NextResponse.json({ error: "Midtrans not configured" }, { status: 503 });

  let body: MidtransNotification;
  try {
    const parsed = await readJson(request);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid payload");
    body = parsed as MidtransNotification;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { order_id, status_code, gross_amount, signature_key, transaction_status } = body;
  if (typeof order_id !== "string" || !order_id || typeof status_code !== "string" || !status_code ||
      typeof gross_amount !== "string" || !gross_amount || typeof signature_key !== "string" || !signature_key ||
      typeof transaction_status !== "string" || !transaction_status) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (!verifyMidtransSignature(order_id, status_code, gross_amount, signature_key, serverKey)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const db = createSupabaseAdminClient();
  const { data: order, error: lookupError } = await db
    .from("orders")
    .select("id, status, payment_status")
    .eq("order_number", order_id)
    .maybeSingle();

  if (lookupError) return NextResponse.json({ error: "Database error" }, { status: 503 });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  // Notifications can be duplicated or arrive out of order. Confirm the
  // current transaction state with Midtrans before mutating order/stock data.
  const statusResponse = await fetch(`${coreApiUrl}/${encodeURIComponent(order_id)}/status`, {
    headers: { Accept: "application/json", Authorization: midtransAuthHeader(serverKey) },
  });
  const current = (await statusResponse.json().catch(() => null)) as
    | { transaction_status?: string; fraud_status?: string }
    | null;
  if (!statusResponse.ok || !current?.transaction_status) {
    return NextResponse.json({ error: "Unable to verify current Midtrans status" }, { status: 503 });
  }

  const currentStatus = current.transaction_status;
  const isPaid =
    isMidtransPaid(currentStatus, current.fraud_status);

  if (isPaid) {
    const { error } = await db.rpc("admin_apply_midtrans_payment_status", { p_order_id: order.id, p_payment_status: "paid" });
    if (error) return NextResponse.json({ error: "Failed to update payment status" }, { status: 503 });
    revalidateTag("store-products", { expire: 0 });
    await sendOrderInvoice(order.id);
  } else if (currentStatus === "refund" || currentStatus === "partial_refund") {
    const { error } = await db
      .from("orders")
      .update({ payment_status: "refunded", updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) return NextResponse.json({ error: "Failed to update refund status" }, { status: 503 });
  } else if (
    (currentStatus === "deny" || currentStatus === "cancel" || currentStatus === "expire" || currentStatus === "failure") &&
    order.payment_status === "unpaid" &&
    (order.status === "pending_confirmation" || order.status === "confirmed")
  ) {
    const { error } = await db.rpc("admin_apply_midtrans_payment_status", { p_order_id: order.id, p_payment_status: "failed" });
    if (error) return NextResponse.json({ error: "Failed to expire payment" }, { status: 503 });
    revalidateTag("store-products", { expire: 0 });
  }

  return NextResponse.json({ received: true });
}
