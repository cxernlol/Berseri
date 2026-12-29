import { getAdminDb } from "@/lib/auth/admin";
import { loadSalesRows } from "@/lib/sales-report";
import { csvCell, jakartaDay, parseReportFilters, reportPaymentStatus } from "@/lib/sales-report-filters";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const filters = parseReportFilters(params);
  let db;
  try { db = await getAdminDb(); }
  catch { return Response.json({ error: "Unauthorized" }, { status: 401 }); }

  const english = params.get("lang") === "en";
  const header = english
    ? ["Order No.", "Date", "Customer Name", "Payment Method", "Payment Status", "Order Status", "Total (IDR)"]
    : ["No Pesanan", "Tanggal", "Nama Pemesan", "Metode Bayar", "Status Bayar", "Status Pesanan", "Total (IDR)"];
  const encoder = new TextEncoder();
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(encoder.encode("\uFEFF" + header.map(csvCell).join(",") + "\n")); },
    async pull(controller) {
      try {
        const rows = await loadSalesRows(db, filters, offset, 500);
        if (!rows.length) { controller.close(); return; }
        const lines = rows.map((row) => [
          row.orderNumber, jakartaDay(new Date(row.createdAt)), row.customerName,
          row.paymentMethod, reportPaymentStatus(row), row.status, row.total,
        ].map(csvCell).join(",")).join("\n");
        controller.enqueue(encoder.encode(lines + "\n"));
        offset += rows.length;
        if (rows.length < 500) controller.close();
      } catch (error) { controller.error(error); }
    },
  });
  return new Response(stream, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="laporan-penjualan.csv"',
    "Cache-Control": "private, no-store",
  } });
}
