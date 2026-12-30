import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/auth/admin";
import { loadSalesRows, loadSalesSummary, REPORT_PAGE_SIZE } from "@/lib/sales-report";
import { parseReportFilters } from "@/lib/sales-report-filters";

export async function GET(request: Request) {
  const filters = parseReportFilters(new URL(request.url).searchParams);
  let db;
  try {
    db = await getAdminDb();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [orders, summary] = await Promise.all([
      loadSalesRows(db, filters, (filters.page - 1) * REPORT_PAGE_SIZE, REPORT_PAGE_SIZE),
      loadSalesSummary(db, filters),
    ]);
    return NextResponse.json({ orders, summary, filters }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Gagal memuat laporan." }, { status: 503 });
  }
}
