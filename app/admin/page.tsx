import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  Flower2,
  LayoutDashboard,
  Package,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const navigation = [
  { label: "Ringkasan", href: "#ringkasan", icon: LayoutDashboard },
  { label: "Pesanan", href: "#pesanan", icon: ShoppingBag },
  { label: "Produk", href: "#produk", icon: Package },
  { label: "Pelanggan", href: "#pelanggan", icon: UsersRound },
];

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-plum-800/70">Memeriksa akses admin...</div>}>
      <AdminPanel />
    </Suspense>
  );
}

async function AdminPanel() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/admin");

  const email = user.email ?? "";
  const admin = user.email_confirmed_at && email ? await isAdminEmail(email) : false;
  if (!admin) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-plum-900">Akses admin diperlukan</h1>
        <p className="mt-3 text-sm text-plum-800/70">Akun {email || "ini"} belum memiliki akses ke dashboard admin.</p>
        <Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-plum-600 px-5 py-3 text-sm font-bold text-white hover:bg-plum-700">Kembali ke dashboard</Link>
      </main>
    );
  }

  const db = createSupabaseAdminClient();
  const [{ count: adminCount }, { count: loginCount }] = await Promise.all([
    db.from("admin_users").select("email", { count: "exact", head: true }),
    db.from("user_logins").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="min-h-screen bg-[#f8f5f3] text-plum-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 border-r border-plum-100 bg-white px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-plum-600 text-white"><Flower2 aria-hidden="true" className="h-5 w-5" /></span>
            <span><span className="block font-brand text-2xl leading-6 text-plum-800">Kembang</span><span className="text-[10px] font-bold tracking-[0.25em] text-plum-600">BERSERI ADMIN</span></span>
          </Link>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-plum-800/45">Menu utama</p>
          <nav aria-label="Navigasi admin" className="space-y-1">
            {navigation.map(({ label, href, icon: Icon }, index) => (
              <a key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${index === 0 ? "bg-plum-50 text-plum-700" : "text-plum-800/65 hover:bg-plum-50 hover:text-plum-700"}`}>
                <Icon aria-hidden="true" className="h-[18px] w-[18px]" />{label}
              </a>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl bg-pastel-bg p-4">
            <p className="text-xs font-bold">Perlu bantuan?</p>
            <p className="mt-1 text-xs leading-5 text-plum-800/60">Hubungi tim pengelola toko untuk bantuan akses.</p>
            <Link href="/" className="mt-3 inline-flex text-xs font-bold text-plum-600 hover:text-plum-800">Lihat website <ArrowUpRight aria-hidden="true" className="ml-1 h-3.5 w-3.5" /></Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-8 flex flex-col gap-5 border-b border-plum-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-plum-800/55">Kembang Berseri <span className="px-1">/</span> Admin</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Ringkasan</h1>
              <p className="mt-1 text-sm text-plum-800/65">Selamat datang, {email}.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden max-w-52 truncate rounded-full border border-plum-100 bg-white px-4 py-2 text-xs font-medium text-plum-800/65 sm:inline-block">{email}</span>
              <DashboardSignOut />
            </div>
          </header>

          <nav aria-label="Navigasi admin" className="mb-7 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {navigation.map(({ label, href, icon: Icon }) => <a key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-plum-100 bg-white px-4 py-2.5 text-xs font-semibold text-plum-700"><Icon aria-hidden="true" className="h-4 w-4" />{label}</a>)}
          </nav>

          <section id="ringkasan" aria-labelledby="overview-title">
            <div className="mb-5 flex items-end justify-between">
              <div><h2 id="overview-title" className="text-lg font-bold">Ikhtisar toko</h2><p className="mt-1 text-xs text-plum-800/55">Data akun saat ini dan area kerja admin.</p></div>
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">Mode template</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard title="Admin aktif" value={adminCount ?? 0} note="Email yang diberi akses" icon={UsersRound} />
              <MetricCard title="Catatan login" value={loginCount ?? 0} note="Riwayat sign-in tersimpan" icon={ChartNoAxesCombined} />
              <MetricCard title="Pesanan" value="—" note="Belum terhubung ke data pesanan" icon={ShoppingBag} placeholder />
              <MetricCard title="Produk" value="—" note="Belum terhubung ke katalog admin" icon={Boxes} placeholder />
            </div>
          </section>

          <div className="mt-7 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
            <section id="pesanan" aria-labelledby="orders-title" className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-50 text-plum-600"><ClipboardList aria-hidden="true" className="h-5 w-5" /></span><div><h2 id="orders-title" className="font-bold">Pesanan terbaru</h2><p className="mt-0.5 text-xs text-plum-800/55">Ringkasan pesanan toko</p></div></div>
                <span className="rounded-full bg-plum-50 px-2.5 py-1 text-[10px] font-bold text-plum-600">Segera hadir</span>
              </div>
              <div className="mt-6 rounded-xl border border-dashed border-plum-200 bg-[#fcfaf9] px-4 py-9 text-center">
                <ShoppingBag aria-hidden="true" className="mx-auto h-6 w-6 text-plum-300" />
                <p className="mt-3 text-sm font-semibold">Belum ada data pesanan</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-plum-800/55">Bagian ini siap dihubungkan setelah alur checkout dan tabel pesanan tersedia.</p>
              </div>
            </section>

            <section aria-labelledby="activity-title" className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-50 text-plum-600"><ChartNoAxesCombined aria-hidden="true" className="h-5 w-5" /></span><div><h2 id="activity-title" className="font-bold">Aktivitas admin</h2><p className="mt-0.5 text-xs text-plum-800/55">Status layanan</p></div></div>
              <ul className="mt-5 divide-y divide-plum-50">
                <StatusRow label="Autentikasi Supabase" status="Aktif" />
                <StatusRow label="Pembatasan akses admin" status="Aktif" />
                <StatusRow label="Manajemen toko" status="Template" />
              </ul>
            </section>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <TemplateSection id="produk" title="Manajemen produk" description="Tempat untuk menambah produk, mengubah harga, stok, dan foto katalog." icon={Package} />
            <TemplateSection id="pelanggan" title="Pelanggan" description="Area ini dapat menampilkan akun pelanggan dan ringkasan aktivitas mereka." icon={UsersRound} />
          </div>
          <p className="mt-8 text-center text-[11px] text-plum-800/45">Dashboard admin Kembang Berseri · Beberapa bagian masih berupa template</p>
        </main>
      </div>
    </div>
  );
}

function MetricCard({ title, value, note, icon: Icon, placeholder = false }: { title: string; value: number | string; note: string; icon: typeof UsersRound; placeholder?: boolean }) {
  return (
    <article className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between"><span className="text-xs font-semibold text-plum-800/60">{title}</span><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-plum-50 text-plum-600"><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span></div>
      <p className={`mt-4 text-3xl font-bold tracking-tight ${placeholder ? "text-plum-300" : "text-plum-900"}`}>{value}</p>
      <p className="mt-1 text-[11px] text-plum-800/50">{note}</p>
      <div className="mt-4 flex items-center gap-1 text-[10px] font-semibold text-plum-500">{placeholder ? <ArrowDownRight aria-hidden="true" className="h-3.5 w-3.5" /> : <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />}{placeholder ? "Menunggu integrasi" : "Data langsung"}</div>
    </article>
  );
}

function StatusRow({ label, status }: { label: string; status: string }) {
  const active = status === "Aktif";
  return <li className="flex items-center justify-between gap-3 py-3 text-xs"><span className="text-plum-800/75">{label}</span><span className={`inline-flex items-center gap-1.5 font-semibold ${active ? "text-emerald-700" : "text-amber-700"}`}><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-500"}`} />{status}</span></li>;
}

function TemplateSection({ id, title, description, icon: Icon }: { id: string; title: string; description: string; icon: typeof Package }) {
  return <section id={id} className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-50 text-plum-600"><Icon aria-hidden="true" className="h-5 w-5" /></span><div><h2 className="font-bold">{title}</h2><p className="mt-0.5 text-xs text-plum-800/55">Area admin</p></div></div><p className="mt-4 text-sm leading-6 text-plum-800/65">{description}</p><span className="mt-4 inline-flex rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-bold text-amber-800">Belum terhubung</span></section>;
}
