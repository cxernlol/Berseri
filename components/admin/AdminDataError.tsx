export function AdminDataError({ section }: { section: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
      <h2 className="font-bold">Data {section} belum tersedia</h2>
      <p className="mt-2 leading-6">Data dashboard selalu dimuat dari Supabase. Pastikan semua migrasi di folder supabase/migrations sudah dijalankan dan database dapat diakses, lalu muat ulang halaman ini.</p>
    </div>
  );
}
