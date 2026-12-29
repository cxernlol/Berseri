import Link from "next/link";
import { BadgeCheck, ClipboardList, ShoppingCart } from "lucide-react";
import { AccountSettings } from "@/components/auth/AccountSettings";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { ProfileAvatarEditor } from "@/components/auth/ProfileAvatarEditor";
import { getDashboardUser } from "@/lib/auth/dashboard-user";

export default async function AccountSettingsPage() {
  const { user } = await getDashboardUser("/dashboard/pengaturan");
  const username = typeof user.user_metadata.username === "string" && user.user_metadata.username.trim()
    ? user.user_metadata.username
    : user.email?.split("@")[0] ?? "Pengguna";
  const phone = typeof user.user_metadata.phone === "string" ? user.user_metadata.phone : "";
  const avatarPath = typeof user.user_metadata.avatar_path === "string" ? user.user_metadata.avatar_path : null;
  const fallbackAvatarUrl = typeof user.user_metadata.avatar_url === "string" && user.user_metadata.avatar_url.startsWith("https://")
    ? user.user_metadata.avatar_url
    : null;

  return <>
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-600">Akun saya</p>
        <h1 className="mt-1 text-3xl font-bold text-plum-900">Pengaturan akun</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/dashboard/pesanan" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-plum-200 px-4 text-sm font-semibold text-plum-800 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-plum-600">
          <ClipboardList aria-hidden="true" className="h-4 w-4" />
          Riwayat Pesanan
        </Link>
        <Link href="/katalog" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-plum-600 px-4 text-sm font-bold text-white transition-colors hover:bg-plum-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600">
          <ShoppingCart aria-hidden="true" className="h-4 w-4" />
          Belanja bunga
        </Link>
      </div>
    </header>

    <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside aria-labelledby="profile-heading" className="rounded-3xl border border-plum-100 bg-white p-5 text-center shadow-sm sm:p-6">
        <ProfileAvatarEditor username={username} avatarPath={avatarPath} fallbackUrl={fallbackAvatarUrl} />
        <h2 id="profile-heading" className="mt-4 break-words text-lg font-bold text-plum-900">@{username}</h2>
        <p className="mt-1 break-all text-xs text-plum-800/55">{user.email ?? "Email tidak tersedia"}</p>
        <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-plum-800/70">
          {user.email_confirmed_at ? <BadgeCheck aria-hidden="true" className="h-4 w-4 text-emerald-600" /> : null}
          {user.email_confirmed_at ? "Email terverifikasi" : "Email belum terverifikasi"}
        </div>
        {phone ? <p className="mt-2 text-xs text-plum-800/55">{phone}</p> : null}
        <div className="mt-5 border-t border-plum-100 pt-4"><DashboardSignOut /></div>
      </aside>

      <AccountSettings username={username} phone={phone} />
    </div>
  </>;
}
