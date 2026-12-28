import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getMidtransConfig, isMidtransPaid, midtransAuthHeader } from "@/lib/midtrans";

export async function GET(request: Request) {
  const { serverKey, coreApiUrl } = getMidtransConfig();
  if (!serverKey) return NextResponse.json({ error: "Midtrans belum dikonfigurasi." }, { status: 503 });

  const orderNumber = new URL(request.url).searchParams.get("orderNumber")?.trim() ?? "";
  if (!orderNumber || orderNumber.length > 64) {
    return NextResponse.json({ error: "Nomor pesanan tidak valid." }, { status: 400 });
  }

  const db = createSupabaseAdminClient();
  const { data: order, error } = await db
    .from("orders")
    .select("id, status, payment_status")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Gagal memuat pesanan." }, { status: 503 });
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });

  if (order.payment_status === "paid") {
    return NextResponse.json({ paid: true, transactionStatus: "settlement" });
  }

  const res = await fetch(`${coreApiUrl}/${encodeURIComponent(orderNumber)}/status`, {
    headers: { Accept: "application/json", Authorization: midtransAuthHeader(serverKey) },
  });
  const data = (await res.json().catch(() => null)) as
    | { transaction_status?: string; fraud_status?: string }
    | null;

  const paid = isMidtransPaid(data?.transaction_status, data?.fraud_status);
  if (paid) {
    await db
      .from("orders")
      .update({ payment_status: "paid", updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (order.status === "pending_confirmation") {
      await db.rpc("admin_update_order_status", { p_order_id: order.id, p_status: "confirmed" });
    }
  }

  return NextResponse.json({ paid, transactionStatus: data?.transaction_status ?? "pending" });
}
