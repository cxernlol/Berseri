export function AdminPageLoading({ layout }: { layout: "list" | "orders" | "report" }) {
  return <section aria-label="Memuat halaman admin" aria-busy="true" className="rounded-2xl border border-plum-100 bg-white p-5 sm:p-6">
    <div aria-hidden="true">
      <div className="mb-5 h-5 w-36 rounded bg-plum-100" />
      {layout === "report" ? <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-14 rounded-xl bg-pastel-bg" />)}</div> : null}
      <div className={layout === "orders" ? "space-y-3" : "divide-y divide-plum-50"}>
        {[0, 1, 2].map((row) => <div key={row} className={layout === "orders" ? "space-y-3 rounded-xl border border-plum-100 p-4" : "flex items-center gap-4 py-4"}>
          <div className="h-3 w-32 rounded bg-plum-100" />
          <div className={layout === "orders" ? "h-3 w-48 max-w-full rounded bg-plum-50" : "h-3 w-20 rounded bg-plum-50"} />
        </div>)}
      </div>
    </div>
    <span className="sr-only">Memuat data admin…</span>
  </section>;
}
