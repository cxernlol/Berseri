"use client";

import { Printer } from "lucide-react";
import { useLanguage } from "@/components/language/LanguageProvider";

export function PrintOrderButton() {
  const { language } = useLanguage();

  function printOrder(event: React.MouseEvent<HTMLButtonElement>) {
    const card = event.currentTarget.closest("[data-order-card]");
    if (!card) return;

    document.getElementById("order-print-root")?.remove();
    const root = document.createElement("div");
    root.id = "order-print-root";
    root.dataset.noTranslate = "";
    const heading = document.createElement("h1");
    heading.textContent = "Kembang Berseri";
    const subtitle = document.createElement("p");
    subtitle.textContent = language === "en" ? "Order receipt" : "Bukti pesanan";
    const copy = card.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("details").forEach((detail) => { detail.open = true; detail.querySelectorAll("button").forEach((button) => button.remove()); });
    copy.querySelector("[data-print-action]")?.remove();
    root.append(heading, subtitle, copy);
    document.body.append(root);

    const cleanup = () => root.remove();
    window.addEventListener("afterprint", cleanup, { once: true });
    try {
      window.print();
    } catch {
      window.removeEventListener("afterprint", cleanup);
      cleanup();
    }
  }

  return (
    <button
      type="button"
      data-print-action
      onClick={printOrder}
      className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-plum-200 px-3.5 text-xs font-semibold text-plum-800 transition-colors hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600"
    >
      <Printer aria-hidden="true" className="h-4 w-4" />
      {language === "en" ? "Print order" : "Cetak pesanan"}
    </button>
  );
}
