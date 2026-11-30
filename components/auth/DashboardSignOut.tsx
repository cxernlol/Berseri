"use client";

import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function DashboardSignOut() {
  const router = useRouter();

  async function signOut() {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/masuk");
    router.refresh();
  }

  return <button type="button" onClick={signOut} className="rounded-full bg-plum-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-plum-700">Keluar</button>;
}
