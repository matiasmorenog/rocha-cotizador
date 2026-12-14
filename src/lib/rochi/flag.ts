/**
 * Rochi in-app assistant — OFF unless explicitly enabled.
 * Server-only helpers. Client UI uses the `enabled` prop from RSC.
 */

import {
  ROCHI_MAX_CHARS,
  ROCHI_MAX_CHARS_WITH_ATTACHMENT,
  ROCHI_MODEL_DEFAULT,
  ROCHI_VISION_MODEL_DEFAULT,
  ROCHI_RATE_LIMIT,
  ROCHI_RATE_WINDOW_MS,
} from "@/lib/rochi/constants";

export {
  ROCHI_MAX_CHARS,
  ROCHI_MAX_CHARS_WITH_ATTACHMENT,
  ROCHI_MODEL_DEFAULT,
  ROCHI_VISION_MODEL_DEFAULT,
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

export function rochiModelId(): string {
  const raw = process.env.ROCHI_MODEL?.trim();
  return raw || ROCHI_MODEL_DEFAULT;
}

/**
 * Multimodal model for attachment OCR (photos / PDF).
 * Falls back to ROCHI_MODEL. Prefer a Gateway model that accepts
 * image + application/pdf (e.g. google/gemini-2.5-flash) when using PDFs.
 */
export function rochiVisionModelId(): string {
  const raw = process.env.ROCHI_VISION_MODEL?.trim();
  if (raw) return raw;
  const chat = process.env.ROCHI_MODEL?.trim();
  return chat || ROCHI_VISION_MODEL_DEFAULT;
}
