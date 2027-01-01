import { NextResponse } from "next/server";
import { reconcileExpiredOrders } from "@/lib/payment-reconciliation";
import { safeEqualSecret } from "@/lib/secure-compare";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !safeEqualSecret(request.headers.get("authorization"), `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await reconcileExpiredOrders();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Reconciliation unavailable" }, { status: 503 });
  }
}
