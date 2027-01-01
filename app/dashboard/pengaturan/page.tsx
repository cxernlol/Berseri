import Link from "next/link";
import { BadgeCheck, ClipboardList } from "lucide-react";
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
    <header className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <h1 className="text-2xl font-bold text-plum-900 sm:text-3xl">Pengaturan akun</h1>
      <Link href="/dashboard/pesanan" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-4 text-sm font-semibold text-plum-800 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-plum-600 sm:w-auto">
        <ClipboardList aria-hidden="true" className="h-4 w-4" />
        Riwayat Pesanan
      </Link>
    </header>

    <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside aria-labelledby="profile-heading" className="rounded-2xl border border-plum-100 bg-white p-4 sm:p-5 md:p-6">
        <div className="flex items-center gap-4 text-left sm:flex-col sm:gap-0 sm:text-center">
          <ProfileAvatarEditor username={username} avatarPath={avatarPath} fallbackUrl={fallbackAvatarUrl} />
          <div className="min-w-0 flex-1 sm:mt-4 sm:w-full sm:flex-none">
            <h2 id="profile-heading" className="wrap-break-word text-base font-bold text-plum-900 sm:text-lg">@{username}</h2>
            <p className="mt-1 break-all text-xs text-plum-800/55">{user.email ?? "Email tidak tersedia"}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-plum-800/70 sm:mt-3 sm:text-xs">
              {user.email_confirmed_at ? <BadgeCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-600" /> : null}
              {user.email_confirmed_at ? "Email terverifikasi" : "Email belum terverifikasi"}
            </div>
            {phone ? <p className="mt-2 text-xs text-plum-800/55">{phone}</p> : null}
          </div>
        </div>
        <div className="mt-4 border-t border-plum-100 pt-4 sm:mt-5"><DashboardSignOut className="w-full sm:w-auto" /></div>
      </aside>

      <AccountSettings username={username} phone={phone} />
    </div>
  </>;
}
