import { NextResponse } from "next/server";
import { getCatalogPage } from "@/lib/products-server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Number(params.get("page") ?? 1);
  const min = Number(params.get("min") ?? 0);
  const max = Number(params.get("max") ?? 0);
  try {
    const result = await getCatalogPage({
      query: params.get("q")?.trim().slice(0, 100) ?? "",
      category: params.get("category") ?? "Semua",
      minPrice: Number.isFinite(min) && min > 0 ? min : undefined,
      maxPrice: Number.isFinite(max) && max > 0 ? max : undefined,
      sortBy: ["terlaris", "termurah", "termahal", "rating"].includes(params.get("sort") ?? "")
        ? params.get("sort") as "terlaris" | "termurah" | "termahal" | "rating"
        : "terlaris",
      page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1000) : 1,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Katalog gagal dimuat." }, { status: 503 });
  }
}
