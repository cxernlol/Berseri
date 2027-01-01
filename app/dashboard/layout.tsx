import { Footer } from "@/components/common/Footer";
import { Navbar } from "@/components/common/Navbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>
    <Navbar />
    <main className="flex-1 bg-pastel-bg py-5 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 pb-[max(0px,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">{children}</div>
    </main>
    <Footer />
  </>;
}
