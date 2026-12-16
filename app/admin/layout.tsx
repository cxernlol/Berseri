import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSidebarSummary } from "@/components/admin/AdminSidebarSummary";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/admin");
  const email = user.email ?? "";
  if (!user.email_confirmed_at || !email || !(await isAdminEmail(email))) {
    return <main className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-2xl font-bold text-plum-900">Akses admin diperlukan</h1><p className="mt-3 text-sm text-plum-800/70">Akun {email || "ini"} belum memiliki akses ke dashboard admin.</p><Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-plum-600 px-5 py-3 text-sm font-bold text-white hover:bg-plum-700">Kembali ke dashboard</Link></main>;
  }
  return <AdminShell email={email} sidebarContent={<Suspense fallback={<div aria-hidden="true" className="h-28 rounded-2xl bg-pastel-bg motion-safe:animate-pulse" />}><AdminSidebarSummary /></Suspense>}>{children}</AdminShell>;
}
