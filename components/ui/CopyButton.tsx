"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { MotionButton } from "@/components/ui/MotionButton";

export function CopyButton({ value, label, successLabel = "Disalin" }: { value: string; label: string; successLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  async function copy() {
    let success = false;
    try {
      await navigator.clipboard.writeText(value);
      success = true;
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      success = document.execCommand("copy");
      textarea.remove();
    }
    if (!success) {
      showToast("Tidak dapat menyalin. Pilih teks secara manual.", "error");
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return <MotionButton type="button" onClick={() => void copy()} aria-label={label} title={label} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-plum-200 px-2 text-[10px] font-semibold text-plum-700 hover:bg-plum-50">
    {copied ? <Check aria-hidden="true" className="h-3 w-3" /> : <Copy aria-hidden="true" className="h-3 w-3" />}
    {copied ? successLabel : label}
  </MotionButton>;
}
