import "server-only";
import { revalidateTag } from "next/cache";
import { getMidtransConfig, isMidtransPaid, midtransAuthHeader } from "@/lib/midtrans";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendOrderInvoice } from "@/lib/invoice-email";

export async function reconcileExpiredOrders(limit = 25) {
  const { serverKey, coreApiUrl } = getMidtransConfig();
  if (!serverKey) throw new Error("Midtrans belum dikonfigurasi.");
  const db = createSupabaseAdminClient();
  const now = Date.now();
  const cutoff = new Date(now - 5 * 60_000).toISOString();
  const retry = new Date(now - 15 * 60_000).toISOString();
  const recent = new Date(now - 24 * 60 * 60_000).toISOString();
  const activeWindow = new Date(now - 24 * 60 * 60_000).toISOString();
  const { data: orders, error } = await db.from("orders")
    .select("id, order_number, payment_status")
    .lt("payment_expires_at", cutoff).gte("payment_expires_at", recent)
    .in("payment_status", ["unpaid", "failed"])
    .or(`payment_checked_at.is.null,payment_checked_at.lt.${retry}`)
    .order("payment_checked_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  if (error) throw error;

  // Also process older unpaid orders if the job was unavailable for a day.
  const candidates = [...orders];
  if (orders.length < limit) {
    const { data: older, error: olderError } = await db.from("orders")
      .select("id, order_number, payment_status")
      .lt("payment_expires_at", recent).eq("payment_status", "unpaid")
      .or(`payment_checked_at.is.null,payment_checked_at.lt.${retry}`)
      .order("payment_checked_at", { ascending: true, nullsFirst: true })
      .limit(limit - orders.length);
    if (olderError) throw olderError;
    candidates.push(...(older ?? []));
  }
  if (candidates.length < limit) {
    const activeLimit = limit - candidates.length;
    const { data: active, error: activeError } = await db.from("orders")
      .select("id, order_number, payment_status")
      .eq("payment_status", "unpaid")
      .gte("created_at", activeWindow)
      .gt("payment_expires_at", new Date(now).toISOString())
      .or(`payment_checked_at.is.null,payment_checked_at.lt.${retry}`)
      .order("payment_checked_at", { ascending: true, nullsFirst: true })
      .limit(activeLimit);
    if (activeError) throw activeError;
    candidates.push(...(active ?? []));
  }
  for (let index = 0; index < candidates.length; index += 5) {
    await Promise.all(candidates.slice(index, index + 5).map(async (order) => {
      try {
        const response = await fetch(`${coreApiUrl}/${encodeURIComponent(order.order_number)}/status`, {
          headers: { Accept: "application/json", Authorization: midtransAuthHeader(serverKey) },
          signal: AbortSignal.timeout(10000),
        });
        const data = await response.json().catch(() => null) as { status_code?: string; transaction_status?: string; fraud_status?: string } | null;
        let status: "paid" | "failed" | null = null;
        if (response.ok && isMidtransPaid(data?.transaction_status, data?.fraud_status)) status = "paid";
        else if ((response.status === 404 || data?.status_code === "404") && order.payment_status === "unpaid") status = "failed";
        else if (response.ok && ["deny", "cancel", "expire", "failure"].includes(data?.transaction_status ?? "")) status = "failed";
        if (status) {
          const { error: updateError } = await db.rpc("admin_apply_midtrans_payment_status", { p_order_id: order.id, p_payment_status: status });
          if (updateError) throw updateError;
          revalidateTag("store-products", { expire: 0 });
          if (status === "paid") await sendOrderInvoice(order.id);
        }
      } catch {
        console.error("Payment reconciliation failed", order.id);
      } finally {
        await db.from("orders").update({ payment_checked_at: new Date().toISOString() }).eq("id", order.id);
      }
    }));
  }
}
