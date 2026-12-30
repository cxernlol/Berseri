import { NextResponse } from "next/server";
import { loadAdminOrdersPage } from "@/app/admin/data";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const pageValue = Number(params.get("page") ?? 1);
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? Math.min(pageValue, 1000000) : 1;
  const status = params.get("status") ?? "all";
  const payment = params.get("payment") ?? "all";
  const query = (params.get("q") ?? "").trim().slice(0, 100);

  try {
    const data = await loadAdminOrdersPage({ page, query, status, payment });
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message.includes("admin");
    return NextResponse.json({ error: unauthorized ? "Unauthorized" : "Gagal memuat pesanan." }, { status: unauthorized ? 401 : 503 });
  }
}
