import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-16 space-y-4">
      <h1 className="text-2xl font-black text-plum-900">Dashboard</h1>
      <Suspense fallback={<p className="text-sm text-plum-800/70">Memuat akun...</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/dashboard");
  if (user.email_confirmed_at && user.email && await isAdminEmail(user.email)) redirect("/admin");

  return (
    <div className="space-y-4">
      <p className="text-sm text-plum-800">Selamat datang, {user.email}.</p>
      <DashboardSignOut />
    </div>
  );
}
