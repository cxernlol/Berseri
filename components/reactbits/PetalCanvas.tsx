"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const PetalCanvasLayer = dynamic(
  () => import("./PetalCanvasLayer").then((module) => module.PetalCanvas),
  { ssr: false },
);

export function PetalCanvas() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }

    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, []);

  return ready ? <PetalCanvasLayer /> : null;
}
