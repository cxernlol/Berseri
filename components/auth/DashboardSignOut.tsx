"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function DashboardSignOut({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const router = useRouter();

  async function signOut() {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/masuk");
    router.refresh();
  }

  return <button type="button" onClick={signOut} aria-label="Keluar" title={compact ? "Keluar" : undefined} className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-plum-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 ${className}`}>
    {compact ? <LogOut aria-hidden="true" className="h-4 w-4" /> : "Keluar"}
  </button>;
}
