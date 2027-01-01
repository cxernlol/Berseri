import "server-only";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type RateLimitRule = {
  bucket: string;
  subject: string;
  limit: number;
  windowSeconds: number;
};

type RateLimitRow = {
  allowed: boolean;
  remaining: number;
  retry_after: number;
};

const fallbackCounters = new Map<string, { windowStart: number; count: number }>();

function checkFallback(rule: RateLimitRule) {
  const now = Date.now();
  const key = `${rule.bucket}:${rule.subject}`;
  const windowMs = rule.windowSeconds * 1000;
  const current = fallbackCounters.get(key);
  const entry = !current || now - current.windowStart >= windowMs
    ? { windowStart: now, count: 0 }
    : current;
  entry.count += 1;
  fallbackCounters.set(key, entry);
  if (fallbackCounters.size > 5000) fallbackCounters.clear();
  const retryAfter = Math.max(Math.ceil((entry.windowStart + windowMs - now) / 1000), 1);
  return {
    allowed: entry.count <= rule.limit,
    remaining: Math.max(rule.limit - entry.count, 0),
    retryAfter,
  };
}

export function getClientIp(request: Request) {
  const candidates = [
    request.headers.get("x-real-ip"),
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0],
    request.headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const candidate of candidates) {
    const ip = candidate?.trim();
    if (ip) return ip.slice(0, 100);
  }
  return "unknown";
}

export async function checkRateLimit(rule: RateLimitRule) {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .rpc("consume_rate_limit", {
        p_bucket: rule.bucket,
        p_subject: rule.subject,
        p_limit: rule.limit,
        p_window_seconds: rule.windowSeconds,
      })
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Rate limit returned no rows");
    const row = data as RateLimitRow;
    return {
      allowed: row.allowed === true,
      remaining: Number(row.remaining) || 0,
      retryAfter: Math.max(Number(row.retry_after) || 1, 1),
    };
  } catch (error) {
    console.error("Rate limit check failed", rule.bucket, error);
    return checkFallback(rule);
  }
}

export async function enforceRateLimits(rules: RateLimitRule[]) {
  for (const rule of rules) {
    const result = await checkRateLimit(rule);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        {
          status: 429,
          headers: {
            "Retry-After": String(result.retryAfter),
            "Cache-Control": "no-store",
          },
        }
      );
    }
  }
  return null;
}
