import { LegalPage } from "@/components/common/LegalPage";

export const metadata = {
  title: "Syarat & Ketentuan",
  alternates: { canonical: "/syarat-ketentuan" },
};

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
