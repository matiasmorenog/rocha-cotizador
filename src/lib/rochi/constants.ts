/** Max user message length (chars). Safe for client + server. */
export const ROCHI_MAX_CHARS = 4_000;

/**
 * After attachment OCR the server may inject a longer transcript.
 * Still capped so prepareQuoteDraft / Gateway stay bounded.
 */
export const ROCHI_MAX_CHARS_WITH_ATTACHMENT = 8_000;

/** Cheap default model via AI Gateway. */
export const ROCHI_MODEL_DEFAULT = "openai/gpt-4o-mini";

/**
 * Default vision/OCR model for attachments.
 * Images work with gpt-4o-mini; PDFs often need Gemini/Claude via Gateway.
 * Override with ROCHI_VISION_MODEL.
 */
export const ROCHI_VISION_MODEL_DEFAULT = "openai/gpt-4o-mini";

/** Soft rate limit: requests per window per staff user. */
export const ROCHI_RATE_LIMIT = 20;
export const ROCHI_RATE_WINDOW_MS = 10 * 60 * 1000;

/** Max tool-loop steps per chat turn. */
export const ROCHI_MAX_STEPS = 6;

export const ROCHI_ACCENT = "#b74723";

export {
  ROCHI_ATTACHMENT_MAX_BYTES,
  ROCHI_ATTACHMENT_MAX_FILES,
  ROCHI_ATTACHMENT_MIME_TYPES,
} from "@/lib/rochi/attachments";
