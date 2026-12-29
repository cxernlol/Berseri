import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(amount);

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]!);

export async function sendOrderInvoice(orderId: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) return;

  const db = createSupabaseAdminClient();
  const token = crypto.randomUUID();
  try {
    const { data: recipient, error: claimError } = await db.rpc("claim_invoice_email", {
      p_order_id: orderId, p_token: token,
    });
    if (claimError || !recipient) return;

    const { data: order, error } = await db.from("orders")
      .select("order_number, customer_name_snapshot, subtotal, discount_amount, total_amount, payment_method, created_at, payment_status, order_items(product_name, quantity, line_total)")
      .eq("id", orderId).single();
    if (error || !order || order.payment_status !== "paid") throw new Error("Order unavailable");

    const rows = (order.order_items as { product_name: string; quantity: number; line_total: number }[])
      .map((item) => `${item.product_name} × ${item.quantity} — ${rupiah(item.line_total)}`);
    const lines = [
      "Kembang Berseri", `Invoice ${order.order_number}`,
      `Terima kasih, ${order.customer_name_snapshot || "pelanggan"}. Pembayaran Anda telah diterima.`,
      `Tanggal pesanan: ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(order.created_at))}`,
      `Metode pembayaran: ${order.payment_method.toUpperCase()}`,
      ...rows, `Subtotal: ${rupiah(order.subtotal)}`,
      ...(order.discount_amount ? [`Diskon: ${rupiah(order.discount_amount)}`] : []),
      `Total dibayar: ${rupiah(order.total_amount)}`,
    ];
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `paid-invoice/${orderId}`,
      },
      body: JSON.stringify({
        from, to: [recipient], subject: `Invoice ${order.order_number} | Kembang Berseri`,
        text: lines.join("\n\n"),
        html: `<div style="font-family:Arial,sans-serif;color:#30202a;max-width:600px">${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => null) as { id?: string } | null;
    if (!response.ok || !result?.id) throw new Error("Resend delivery failed");
    const { error: saveError } = await db.from("invoice_emails").update({
      sent_at: new Date().toISOString(), resend_id: result.id, lease_until: null, lease_token: null,
    }).eq("order_id", orderId).eq("lease_token", token);
    if (saveError) throw new Error("Invoice receipt unavailable");
  } catch {
    console.error("Invoice email delivery failed", orderId);
    await db.from("invoice_emails").update({ lease_until: null, lease_token: null })
      .eq("order_id", orderId).eq("lease_token", token);
  }
}

export async function retryInvoiceEmails() {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.from("invoice_emails").select("order_id")
    .is("sent_at", null).or(`lease_until.is.null,lease_until.lt.${new Date().toISOString()}`)
    .order("created_at").limit(25);
  if (error) throw new Error("Invoice queue unavailable");
  for (let index = 0; index < data.length; index += 5) {
    await Promise.all(data.slice(index, index + 5).map((row) => sendOrderInvoice(row.order_id)));
  }
}
