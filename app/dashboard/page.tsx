import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Mail, Package, ShoppingBag, UserRound } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-pastel-bg py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<p className="py-12 text-center text-sm text-plum-800/70">Memuat akun...</p>}>
            <DashboardContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}

async function DashboardContent() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/dashboard");
  if (user.email_confirmed_at && user.email && await isAdminEmail(user.email)) redirect("/admin");

  return (
    <>
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-plum-600">Akun saya</p>
          <h1 className="text-3xl sm:text-4xl font-black text-plum-900">Selamat datang kembali</h1>
          <p className="text-sm text-plum-800/70">Kelola akun dan lihat informasi pesananmu di sini.</p>
        </div>
        <Link href="/katalog" className="inline-flex items-center justify-center gap-2 rounded-full bg-plum-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-plum-700">
          <ShoppingBag aria-hidden="true" className="h-4 w-4" />
          Belanja bunga
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]">
        <section aria-labelledby="orders-heading" className="rounded-3xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pastel-pink text-plum-700">
              <Package aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="orders-heading" className="text-lg font-bold text-plum-900">Riwayat pesanan</h2>
              <p className="text-xs text-plum-800/60">Pesanan terbaru dari akunmu</p>
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-plum-200 bg-pastel-bg px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-plum-600 shadow-2xs">
              <Package aria-hidden="true" className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-plum-900">Belum ada pesanan tersimpan</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-plum-800/70">
              Pesanan yang dibuat saat ini dikonfirmasi melalui WhatsApp, jadi belum muncul sebagai riwayat akun.
            </p>
            <Link href="/katalog" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-plum-600 hover:text-plum-800">
              Lihat katalog <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <aside aria-labelledby="account-heading" className="rounded-3xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pastel-pink text-plum-700">
              <UserRound aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="account-heading" className="text-lg font-bold text-plum-900">Detail akun</h2>
              <p className="text-xs text-plum-800/60">Informasi akunmu</p>
            </div>
          </div>

          <dl className="space-y-4">
            <div>
              <dt className="mb-1 flex items-center gap-2 text-xs font-semibold text-plum-800/60">
                <Mail aria-hidden="true" className="h-4 w-4" /> Email
              </dt>
              <dd className="break-all text-sm font-semibold text-plum-900">{user.email ?? "Email tidak tersedia"}</dd>
            </div>
            <div>
              <dt className="mb-1 text-xs font-semibold text-plum-800/60">Status email</dt>
              <dd className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum-900">
                {user.email_confirmed_at ? <BadgeCheck aria-hidden="true" className="h-4 w-4 text-emerald-600" /> : null}
                {user.email_confirmed_at ? "Terverifikasi" : "Belum terverifikasi"}
              </dd>
            </div>
          </dl>

          <div className="mt-7 border-t border-plum-100 pt-5">
            <DashboardSignOut />
          </div>
        </aside>
      </div>
    </>
  );
}
