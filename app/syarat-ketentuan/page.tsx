import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: "Syarat pemesanan dan penggunaan situs Kembang Berseri.",
};

export default function TermsPage() {
  return <LegalDocument kind="terms" />;
}
