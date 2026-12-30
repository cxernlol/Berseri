export default function AdminLoading() {
  return (
    <section aria-label="Memuat halaman admin" aria-busy="true" className="animate-pulse motion-reduce:animate-none [animation-duration:400ms]">
      <div className="mb-5 space-y-2">
        <div className="h-3 w-24 rounded bg-plum-100" />
        <div className="h-7 w-44 rounded bg-plum-100" />
        <div className="h-4 w-72 max-w-full rounded bg-plum-50" />
      </div>
      <div className="rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="h-5 w-36 rounded bg-plum-100" />
          <div className="h-4 w-28 rounded bg-plum-50" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="h-16 rounded-xl border border-plum-50 bg-pastel-bg" />
          ))}
        </div>
      </div>
      <span className="sr-only">Memuat data admin...</span>
    </section>
  );
}
