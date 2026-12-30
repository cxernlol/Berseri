export default function Loading() {
  return (
    <main
      className="flex flex-1 items-center justify-center px-4 py-24"
      role="status"
      aria-label="Memuat halaman"
    >
      <div className="flex items-center gap-3 text-sm font-semibold text-plum-700 animate-scale-in">
        <span className="h-5 w-5 animate-spin motion-reduce:animate-none rounded-full border-2 border-plum-200 border-t-plum-600 [animation-duration:400ms]" />
        Memuat halaman...
      </div>
    </main>
  );
}
