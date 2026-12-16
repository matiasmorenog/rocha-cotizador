import {
  QUOTE_FROM_TEXT_RATE_LIMIT,
  QUOTE_FROM_TEXT_RATE_WINDOW_MS,
} from "@/lib/quote-from-text/constants";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * In-memory per-key rate limit (single Node instance).
 * Good enough for admin staff; not a distributed limiter.
 */
export function takeQuoteFromTextRateLimit(
  key: string,
  limit = QUOTE_FROM_TEXT_RATE_LIMIT,
  windowMs = QUOTE_FROM_TEXT_RATE_WINDOW_MS,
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
export function resetQuoteFromTextRateLimit(): void {
  buckets.clear();
}
