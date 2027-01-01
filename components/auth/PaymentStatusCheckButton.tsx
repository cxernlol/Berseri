"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export function PaymentStatusCheckButton({ orderNumber, orderId }: { orderNumber: string; orderId: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    try {
      const response = await fetch(`/api/midtrans/status?orderNumber=${encodeURIComponent(orderNumber)}`, {
        headers: { "x-order-token": orderId },
        cache: "no-store",
      });
      const data = await response.json().catch(() => null) as
        | { paid?: boolean; failed?: boolean; requiresReview?: boolean; error?: string }
        | null;
      if (!response.ok) throw new Error(data?.error || "Status pembayaran belum dapat diperiksa.");
      if (data?.paid) {
        showToast(data.requiresReview ? "Pembayaran diterima dan perlu ditinjau tim." : "Pembayaran berhasil dikonfirmasi.", "success");
        router.refresh();
      } else if (data?.failed) {
        showToast("Pembayaran gagal atau telah kedaluwarsa.", "error");
        router.refresh();
      } else {
        showToast("Pembayaran belum diterima. Coba lagi nanti.", "info");
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Status pembayaran belum dapat diperiksa.", "error");
    } finally {
      setChecking(false);
    }
  }

  return <button type="button" disabled={checking} onClick={() => void check()} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-plum-200 px-3 text-[11px] font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-50 sm:min-h-9 sm:w-auto sm:justify-start">
    <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
    {checking ? "Memeriksa..." : "Cek status pembayaran"}
  </button>;
}
