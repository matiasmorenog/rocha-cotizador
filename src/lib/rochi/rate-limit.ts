import {
  ROCHI_RATE_LIMIT,
  ROCHI_RATE_WINDOW_MS,
} from "@/lib/rochi/constants";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * In-memory per-key rate limit (single Node instance).
 * Same pattern as quote-from-text.
 */
export function takeRochiRateLimit(
  key: string,
  limit = ROCHI_RATE_LIMIT,
  windowMs = ROCHI_RATE_WINDOW_MS,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || now >= cur.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (cur.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }
  cur.count += 1;
  return { ok: true };
}

/** Test helper. */
export function resetRochiRateLimit(): void {
  buckets.clear();
}
