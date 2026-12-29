import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(amount);

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]!);

export type InvoiceOrder = {
  order_number: string;
  customer_name_snapshot: string | null;
  subtotal: number;
  discount_amount: number | null;
  total_amount: number;
  payment_method: string;
  created_at: string;
  order_items: { product_name: string; quantity: number; line_total: number }[];
};

const paymentLabel = (method: string) => {
  const words = method.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const serif = "font-family:Georgia,'Times New Roman',serif;";
const line = "border-bottom:1px solid #e6d8dc;";

const amountRow = (label: string, value: string, style: string) => `
<tr><td style="padding:6px 12px 6px 0;${style}">${label}</td><td align="right" style="padding:6px 0;white-space:nowrap;${style}">${value}</td></tr>`;

export function renderInvoiceEmail(order: InvoiceOrder): string {
  const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" })
    .format(new Date(order.created_at));
  const name = escapeHtml(order.customer_name_snapshot || "pelanggan");

  const items = order.order_items.map((item) => `
<tr>
<td style="padding:14px 12px 14px 0;${line}">${escapeHtml(item.product_name)}<br><span style="font-size:13px;color:#65545c;">Jumlah: ${item.quantity}</span></td>
<td align="right" valign="top" style="padding:14px 0;white-space:nowrap;${line}">${rupiah(item.line_total)}</td>
</tr>`).join("");

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Invoice ${escapeHtml(order.order_number)} | Kembang Berseri</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f1f0;font-family:Arial,Helvetica,sans-serif;color:#2c1820;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Pembayaran ${rupiah(order.total_amount)} telah diterima.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f1f0;">
<tr><td align="center" style="padding:32px 12px;">
<!--[if mso]><table role="presentation" width="520" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#ffffff;">
<tr><td align="left" style="padding:36px 24px;">
<div style="${serif}font-size:22px;color:#62244b;">Kembang Berseri</div>
<h1 style="margin:36px 0 12px;${serif}font-size:30px;font-weight:normal;line-height:1.25;">Pembayaran diterima</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.65;color:#51434a;">Terima kasih, ${name}. Berikut rincian pesanan Anda.</p>
<p style="margin:0 0 28px;font-size:14px;line-height:1.9;color:#65545c;">
Invoice: <span style="color:#2c1820;word-break:break-all;">${escapeHtml(order.order_number)}</span><br>
Tanggal pesanan: <span style="color:#2c1820;">${date}</span><br>
Metode pembayaran: <span style="color:#2c1820;">${escapeHtml(paymentLabel(order.payment_method))}</span>
</p>
<table width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:15px;line-height:1.5;border-top:1px solid #e6d8dc;">${items}
${amountRow("Subtotal", rupiah(order.subtotal), "padding-top:16px;color:#65545c;")}
${order.discount_amount ? amountRow("Diskon", "−" + rupiah(order.discount_amount), "color:#65545c;") : ""}
${amountRow("Total dibayar", rupiah(order.total_amount), "padding-top:12px;font-size:18px;font-weight:bold;color:#62244b;")}
</table>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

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

    const invoiceOrder: InvoiceOrder = {
      order_number: order.order_number,
      customer_name_snapshot: order.customer_name_snapshot,
      subtotal: order.subtotal,
      discount_amount: order.discount_amount,
      total_amount: order.total_amount,
      payment_method: order.payment_method,
      created_at: order.created_at,
      order_items: order.order_items as InvoiceOrder["order_items"],
    };
    const rows = invoiceOrder.order_items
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
        html: renderInvoiceEmail(invoiceOrder),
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
