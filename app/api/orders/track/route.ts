import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const orderNumber = new URL(request.url).searchParams.get("orderNumber")?.trim().toUpperCase() ?? "";
  if (!orderNumber || orderNumber.length > 64 || !/^[A-Z0-9-]+$/.test(orderNumber)) {
    return NextResponse.json({ error: "Format nomor pesanan tidak valid." }, { status: 400 });
  }

  const { data: order, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("order_number, status, payment_status, tracking_number, delivery_city, delivery_date, delivery_time, created_at, status_history:order_status_history(status, changed_at), items:order_items(quantity)")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Gagal melacak pesanan." }, { status: 503 });
  }
  if (!order) {
    return NextResponse.json({ error: "Nomor pesanan tidak ditemukan." }, { status: 404 });
  }

  const history = [...(order.status_history ?? [])].sort(
    (left, right) => new Date(left.changed_at).getTime() - new Date(right.changed_at).getTime()
  );
  if (!history.some((entry) => entry.status === "pending_confirmation")) {
    history.unshift({ status: "pending_confirmation", changed_at: order.created_at });
  }
  if (!history.some((entry) => entry.status === order.status)) {
    history.push({ status: order.status, changed_at: order.created_at });
  }

  const itemCount = (order.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0);

  // Return only non-PII order & shipment fields on this public lookup endpoint.
  return NextResponse.json(
    {
      orderNumber: order.order_number,
      status: order.status,
      paymentStatus: order.payment_status,
      trackingNumber: order.tracking_number,
      deliveryCity: order.delivery_city,
      deliveryDate: order.delivery_date,
      deliveryTime: order.delivery_time,
      createdAt: order.created_at,
      itemCount,
      history,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
