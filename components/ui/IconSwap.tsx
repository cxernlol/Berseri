import type { ReactNode } from "react";

export function IconSwap({ active, on, off }: { active: boolean; on: ReactNode; off: ReactNode }) {
  return (
    <span className="ui-icon-swap" aria-hidden="true">
      <span data-visible={active}>{on}</span>
      <span data-visible={!active}>{off}</span>
    </span>
  );
}
