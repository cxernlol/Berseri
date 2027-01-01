import "server-only";
import { timingSafeEqual } from "node:crypto";

export function safeEqualSecret(
  provided: string | null | undefined,
  expected: string | null | undefined
) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
