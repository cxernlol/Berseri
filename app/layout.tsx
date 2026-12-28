import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Great_Vibes } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/components/ui/Toast";
import { PetalCanvas } from "@/components/reactbits/PetalCanvas";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { LanguageProvider } from "@/components/language/LanguageProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.kembangberseri.my.id"),
  title: {
    default: "Kembang Berseri | Buket Bunga Bandung",
    template: "%s | Kembang Berseri",
  },
  description:
    "Pesan buket bunga segar Kembang Berseri untuk wisuda, ulang tahun, pernikahan, dan momen spesial. Dirangkai dengan cermat di Bandung.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Kembang Berseri",
    title: "Kembang Berseri | Buket Bunga Bandung",
    description:
      "Pesan buket bunga segar Kembang Berseri untuk wisuda, ulang tahun, pernikahan, dan momen spesial. Dirangkai dengan cermat di Bandung.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kembang Berseri | Buket Bunga Bandung",
    description:
      "Pesan buket bunga segar Kembang Berseri untuk wisuda, ulang tahun, pernikahan, dan momen spesial. Dirangkai dengan cermat di Bandung.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${greatVibes.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-pastel-bg text-plum-900">
        <CartProvider>
          <ToastProvider>
            <LanguageProvider>
              <PetalCanvas />
              {children}
              <CartDrawer />
            </LanguageProvider>
          </ToastProvider>
        </CartProvider>
      </body>
    </html>
  );
}
