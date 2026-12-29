import { Suspense } from "react";
import { AdminDataError } from "@/components/admin/AdminDataError";
import { SalesReportView } from "@/components/admin/SalesReportView";
import { getAdminDb } from "@/lib/auth/admin";
import { loadSalesRows, loadSalesSummary, REPORT_PAGE_SIZE } from "@/lib/sales-report";
import { parseReportFilters } from "@/lib/sales-report-filters";

type Search = Record<string, string | string[] | undefined>;

async function Report({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const search = new URLSearchParams();
  for (const key of ["from", "to", "payment", "page"]) {
    if (typeof params[key] === "string") search.set(key, params[key]);
  }
  const filters = parseReportFilters(search);
  const result = await (async () => {
    try {
    const db = await getAdminDb();
    const [orders, summary] = await Promise.all([
      loadSalesRows(db, filters, (filters.page - 1) * REPORT_PAGE_SIZE, REPORT_PAGE_SIZE),
      loadSalesSummary(db, filters),
    ]);
      return { orders, summary };
    } catch {
      return null;
    }
  })();
  if (!result) return <AdminDataError section="laporan" />;
  return <SalesReportView orders={result.orders} summary={result.summary} filters={filters} pageSize={REPORT_PAGE_SIZE} />;
}

export default function AdminReportPage({ searchParams }: { searchParams: Promise<Search> }) {
  return <Suspense fallback={<p role="status">Memuat laporan…</p>}><Report searchParams={searchParams} /></Suspense>;
}
