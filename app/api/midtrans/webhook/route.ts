import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getMidtransConfig, verifyMidtransSignature } from "@/lib/midtrans";

type MidtransNotification = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
};

export async function POST(request: Request) {
  const { serverKey } = getMidtransConfig();
  if (!serverKey) return NextResponse.json({ error: "Midtrans not configured" }, { status: 503 });

  let body: MidtransNotification;
  try {
    body = (await request.json()) as MidtransNotification;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = body;
  if (!order_id || !status_code || !gross_amount || !signature_key || !transaction_status) {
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

  const isPaid =
    transaction_status === "settlement" ||
    (transaction_status === "capture" && (!fraud_status || fraud_status === "accept"));

  if (isPaid) {
    const { error } = await db
      .from("orders")
      .update({ payment_status: "paid", updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) return NextResponse.json({ error: "Failed to update payment status" }, { status: 503 });

    if (order.status === "pending_confirmation") {
      // Reserve stock when payment succeeds; don't fail the webhook if stock was depleted manually.
      await db.rpc("admin_update_order_status", { p_order_id: order.id, p_status: "confirmed" });
    }
  } else if (transaction_status === "refund" || transaction_status === "partial_refund") {
    const { error } = await db
      .from("orders")
      .update({ payment_status: "refunded", updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) return NextResponse.json({ error: "Failed to update refund status" }, { status: 503 });
  } else if (
    (transaction_status === "deny" || transaction_status === "cancel" || transaction_status === "expire") &&
    order.payment_status === "unpaid" &&
    (order.status === "pending_confirmation" || order.status === "confirmed")
  ) {
    await db.rpc("admin_update_order_status", { p_order_id: order.id, p_status: "cancelled" });
  }

  return NextResponse.json({ received: true });
}
