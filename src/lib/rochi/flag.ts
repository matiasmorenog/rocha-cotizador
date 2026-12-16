/**
 * Rochi in-app assistant — OFF unless explicitly enabled.
 * Server-only helpers. Client UI uses the `enabled` prop from RSC.
 */

import {
  ROCHI_MAX_CHARS,
  ROCHI_MODEL_DEFAULT,
  ROCHI_RATE_LIMIT,
  ROCHI_RATE_WINDOW_MS,
} from "@/lib/rochi/constants";

export {
  ROCHI_MAX_CHARS,
  ROCHI_MODEL_DEFAULT,
  ROCHI_RATE_LIMIT,
  ROCHI_RATE_WINDOW_MS,
};

function envFlagOn(raw: string | undefined): boolean {
  const v = raw?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** Server gate for API + RSC prop. */
export function isRochiEnabled(): boolean {
  return envFlagOn(process.env.ROCHI_ENABLED);
}

/** Customer-side Rochi — separate switch so it can ship after the admin one. */
export function isRochiCustomerEnabled(): boolean {
  return isRochiEnabled() && envFlagOn(process.env.ROCHI_CUSTOMER_ENABLED);
}

export function rochiModelId(): string {
  const raw = process.env.ROCHI_MODEL?.trim();
  return raw || ROCHI_MODEL_DEFAULT;
}
