export default function DashboardLoading() {
  return <div aria-label="Memuat akun..." aria-busy="true" className="space-y-5 motion-safe:animate-pulse">
    <div className="h-8 w-56 rounded bg-plum-100" />
    <div className="h-48 rounded-3xl border border-plum-100 bg-white" />
  </div>;
}
