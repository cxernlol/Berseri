import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

type SearchParams = Promise<{
  order_id?: string;
  transaction_status?: string;
  status_code?: string;
}>;

export const metadata = {
  title: "Status Pembayaran",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutFinishPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="min-h-screen bg-pastel-bg py-16 px-4 flex items-center justify-center">
      <Suspense
        fallback={
          <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-plum-100 text-center text-xs text-plum-800/70">
            Memuat status pembayaran...
          </div>
        }
      >
        <FinishCard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FinishCard({ searchParams }: { searchParams: SearchParams }) {
  const { order_id, transaction_status, status_code } = await searchParams;
  const status = (transaction_status ?? "").toLowerCase();

  const isSuccess = status === "settlement" || status === "capture" || status_code === "200";
  const isFailed = status === "deny" || status === "cancel" || status === "expire" || status === "failure";

  const Icon = isSuccess ? CheckCircle2 : isFailed ? XCircle : Clock;
  const iconStyle = isSuccess
    ? "bg-emerald-100 text-emerald-600"
    : isFailed
      ? "bg-rose-100 text-rose-600"
      : "bg-amber-100 text-amber-600";
  const title = isSuccess
    ? "Pembayaran Berhasil"
    : isFailed
      ? "Pembayaran Tidak Selesai"
      : "Menunggu Pembayaran";
  const description = isSuccess
    ? "Terima kasih! Pembayaranmu sudah diterima dan pesanan sedang diproses."
    : isFailed
      ? "Transaksi dibatalkan atau kedaluwarsa. Silakan buat pesanan baru jika masih membutuhkan."
      : "Pembayaranmu sedang menunggu konfirmasi dari penyedia pembayaran.";

  return (
    <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-3xl border border-plum-100 shadow-md text-center space-y-5">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${iconStyle}`}>
        <Icon className="w-9 h-9" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-plum-900">{title}</h1>
        {order_id && (
          <p className="text-xs text-plum-800/80">
            Nomor Pesanan: <span className="font-mono font-bold text-plum-900">{order_id}</span>
          </p>
        )}
        <p className="text-xs text-plum-800/70">{description}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
        <Link
          href="/dashboard/pesanan"
          className="px-5 py-2.5 rounded-full bg-plum-600 hover:bg-plum-700 text-white font-semibold text-xs"
        >
          Lihat Pesanan
        </Link>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full bg-pastel-pink hover:bg-pastel-rose text-plum-900 font-semibold text-xs border border-plum-200"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
