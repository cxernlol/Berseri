"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function RealtimeOrderSync() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel("customer-order-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        window.dispatchEvent(new CustomEvent("berseri-order-change", {
          detail: payload.new as { id?: string; status?: string; payment_status?: string },
        }));
        router.refresh();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router]);

  return null;
}
