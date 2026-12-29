import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Kebijakan penggunaan dan pelindungan data pelanggan Kembang Berseri.",
};

export default function PrivacyPage() {
  return <LegalDocument kind="privacy" />;
}
