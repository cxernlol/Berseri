import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Package, ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { ProfileAvatarEditor } from "@/components/auth/ProfileAvatarEditor";
import { AccountSettings } from "@/components/auth/AccountSettings";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";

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

  const username = typeof user.user_metadata.username === "string" && user.user_metadata.username.trim()
    ? user.user_metadata.username
    : user.email?.split("@")[0] ?? "Pengguna";
  const phone = typeof user.user_metadata.phone === "string" ? user.user_metadata.phone : "";
  const avatarPath = typeof user.user_metadata.avatar_path === "string" ? user.user_metadata.avatar_path : null;
  const fallbackAvatarUrl = typeof user.user_metadata.avatar_url === "string" && user.user_metadata.avatar_url.startsWith("https://")
    ? user.user_metadata.avatar_url
    : null;
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("id, order_number, status, total_amount, created_at, order_items(product_name, product_slug, quantity)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <>
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-plum-600">Akun saya</p>
          <h1 className="text-3xl sm:text-4xl font-black text-plum-900">Pengaturan akun</h1>
          <p className="text-sm text-plum-800/70">Kelola profil, kata sandi, dan informasi pesananmu.</p>
        </div>
        <Link href="/katalog" className="inline-flex items-center justify-center gap-2 rounded-full bg-plum-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-plum-700">
          <ShoppingBag aria-hidden="true" className="h-4 w-4" />
          Belanja bunga
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside aria-labelledby="profile-heading" className="rounded-3xl border border-plum-100 bg-white p-6 text-center shadow-sm sm:p-8">
          <ProfileAvatarEditor username={username} avatarPath={avatarPath} fallbackUrl={fallbackAvatarUrl} />
          <h2 id="profile-heading" className="mt-4 break-words text-lg font-bold text-plum-900">@{username}</h2>
          <p className="mt-1 break-all text-xs text-plum-800/55">{user.email ?? "Email tidak tersedia"}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-plum-800/70">
            {user.email_confirmed_at ? <BadgeCheck aria-hidden="true" className="h-4 w-4 text-emerald-600" /> : null}
            {user.email_confirmed_at ? "Email terverifikasi" : "Email belum terverifikasi"}
          </div>
          {phone ? <p className="mt-2 text-xs text-plum-800/55">{phone}</p> : null}
          <div className="mt-6 border-t border-plum-100 pt-5">
            <DashboardSignOut />
          </div>
        </aside>

        <AccountSettings username={username} phone={phone} />
      </div>

      <section aria-labelledby="orders-heading" className="mt-6 rounded-3xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pastel-pink text-plum-700"><Package aria-hidden="true" className="h-5 w-5" /></span>
          <div><h2 id="orders-heading" className="text-lg font-bold text-plum-900">Riwayat pesanan</h2><p className="text-xs text-plum-800/60">Pesanan terbaru dari akunmu</p></div>
        </div>
        {ordersError ? (
          <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-7 text-center text-sm text-amber-900">Riwayat pesanan belum dapat dimuat. Silakan coba lagi nanti.</p>
        ) : orders?.length ? (
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id} className="rounded-2xl border border-plum-100 bg-pastel-bg/60 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-sm font-bold text-plum-900">{order.order_number}</p>
                    <p className="mt-1 text-xs text-plum-800/60">{new Date(order.created_at).toLocaleDateString("id-ID")} · {order.order_items?.length ?? 0} jenis produk</p>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <span className="rounded-full bg-pastel-pink px-3 py-1.5 text-[10px] font-bold text-plum-700">{order.status.replaceAll("_", " ")}</span>
                    <span className="text-sm font-bold text-plum-900">{formatRupiah(order.total_amount)}</span>
                  </div>
                </div>
                {order.order_items?.length ? (
                  <ul className="mt-3 divide-y divide-plum-100 border-t border-plum-100">
                    {order.order_items.map((item, index) => (
                      <li key={`${order.id}-${item.product_slug}-${index}`} className="py-3">
                        <Link
                          href={`/katalog/${item.product_slug}`}
                          className="flex items-center justify-between gap-4 text-sm font-semibold text-plum-800 transition-colors hover:text-plum-600"
                        >
                          <span className="min-w-0 truncate">{item.product_name}</span>
                          <span className="shrink-0 text-xs font-medium text-plum-800/60">{item.quantity}× · Lihat detail</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
        <div className="rounded-2xl border border-dashed border-plum-200 bg-pastel-bg px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-plum-600 shadow-2xs"><Package aria-hidden="true" className="h-5 w-5" /></div>
          <h3 className="font-bold text-plum-900">Belum ada pesanan tersimpan</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-plum-800/70">Pesanan yang dibuat saat ini dikonfirmasi melalui WhatsApp, jadi belum muncul sebagai riwayat akun.</p>
          <Link href="/katalog" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-plum-600 hover:text-plum-800">Lihat katalog <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>
        )}
      </section>
    </>
  );
}
