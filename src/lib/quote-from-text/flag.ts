/**
 * Cotización desde texto libre — OFF unless explicitly enabled.
 * Never default-on in production; unset / false / empty = disabled.
 *
 * Server-only helpers. Client UI uses the `enabled` prop from RSC +
 * constants from `./constants` (no env reads on the client).
 */

import {
  QUOTE_FROM_TEXT_MAX_CHARS,
  QUOTE_FROM_TEXT_MODEL_DEFAULT,
  QUOTE_FROM_TEXT_RATE_LIMIT,
  QUOTE_FROM_TEXT_RATE_WINDOW_MS,
} from "@/lib/quote-from-text/constants";

export {
  QUOTE_FROM_TEXT_MAX_CHARS,
  QUOTE_FROM_TEXT_MODEL_DEFAULT,
  QUOTE_FROM_TEXT_RATE_LIMIT,
  QUOTE_FROM_TEXT_RATE_WINDOW_MS,
};

function envFlagOn(raw: string | undefined): boolean {
  const v = raw?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** Server gate for API + RSC prop. */
export function isQuoteFromTextEnabled(): boolean {
  return envFlagOn(process.env.QUOTE_FROM_TEXT_ENABLED);
}

export function quoteFromTextModelId(): string {
  const raw = process.env.QUOTE_FROM_TEXT_MODEL?.trim();
  return raw || QUOTE_FROM_TEXT_MODEL_DEFAULT;
}
