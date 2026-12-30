"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function DashboardSignOut({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      aria-label="Keluar"
      title={compact ? "Keluar" : undefined}
      className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-plum-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 ${className}`}
    >
      <LogOut aria-hidden="true" className="h-4 w-4" />
      {compact ? null : <span>{pending ? "Keluar..." : "Keluar"}</span>}
    </button>
  );
}
