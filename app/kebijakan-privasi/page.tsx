import { LegalPage } from "@/components/common/LegalPage";

export const metadata = {
  title: "Kebijakan Privasi",
  alternates: { canonical: "/kebijakan-privasi" },
};

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
