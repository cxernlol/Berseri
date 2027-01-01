export default function CustomerLoading() {
  return (
    <section aria-label="Memuat daftar pelanggan" aria-busy="true" className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm motion-safe:animate-pulse sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2"><div className="h-5 w-48 rounded bg-plum-100" /><div className="h-3 w-72 max-w-full rounded bg-plum-50" /></div>
        <div className="h-10 w-full rounded-xl bg-plum-50 sm:w-72" />
      </div>
      <div className="mb-5 flex gap-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-10 w-24 rounded-xl bg-plum-50" />)}</div>
      <div className="space-y-3">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="h-16 rounded-xl border border-plum-50 bg-pastel-bg" />)}</div>
      <span className="sr-only">Memuat daftar pelanggan...</span>
    </section>
  );
}
