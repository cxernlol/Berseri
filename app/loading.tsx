export default function Loading() {
  return (
    <main className="flex flex-1 px-4 py-10 sm:px-6 lg:px-8" role="status" aria-label="Memuat halaman" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl animate-pulse motion-reduce:animate-none">
        <div className="mb-8 space-y-3">
          <div className="h-3 w-24 rounded-full bg-plum-100" />
          <div className="h-8 w-72 max-w-full rounded-xl bg-plum-100" />
          <div className="h-4 w-96 max-w-full rounded-lg bg-plum-50" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-28 rounded-2xl border border-plum-100 bg-white" />)}
        </div>
        <div className="mt-5 h-72 rounded-2xl border border-plum-100 bg-white" />
      </div>
      <span className="sr-only">Memuat halaman...</span>
    </main>
  );
}
