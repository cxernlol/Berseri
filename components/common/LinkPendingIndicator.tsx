"use client";

import { useLinkStatus } from "next/link";

export function LinkPendingIndicator() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-current ${pending ? "opacity-100" : "opacity-0"}`} />;
}
