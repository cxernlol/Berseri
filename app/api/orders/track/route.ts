import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const raw = (params.get("orderNumber") ?? params.get("q") ?? "").trim();
  if (!raw || raw.length > 100 || !/^[A-Za-z0-9_-]+$/.test(raw)) {
    return NextResponse.json({ error: "Format nomor pesanan atau resi tidak valid." }, { status: 400 });
  }

  const { data: order, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("order_number, status, payment_status, tracking_number, delivery_city, delivery_date, delivery_time, created_at, status_history:order_status_history(status, changed_at), items:order_items(quantity)")
    .or(`order_number.ilike.${raw},tracking_number.ilike.${raw}`)
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Gagal melacak pesanan." }, { status: 503 });
  }
  if (!order) {
    return NextResponse.json({ error: "Nomor pesanan atau resi tidak ditemukan." }, { status: 404 });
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
