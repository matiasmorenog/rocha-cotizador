/** Max user message length (chars). Safe for client + server. */
export const ROCHI_MAX_CHARS = 4_000;

/** Cheap default model via AI Gateway (vision-capable for photo orders). */
export const ROCHI_MODEL_DEFAULT = "openai/gpt-4o-mini";

/** Soft rate limit: requests per window per staff user. */
export const ROCHI_RATE_LIMIT = 20;
export const ROCHI_RATE_WINDOW_MS = 10 * 60 * 1000;

/** Max tool-loop steps per chat turn (vision + prepareQuoteDraft needs headroom). */
export const ROCHI_MAX_STEPS = 8;

export const ROCHI_ACCENT = "#b74723";

export {
  ROCHI_ATTACHMENT_MAX_BYTES,
  ROCHI_ATTACHMENT_MAX_COUNT,
  ROCHI_IMAGE_MEDIA_TYPES,
} from "@/lib/rochi/attachments";
