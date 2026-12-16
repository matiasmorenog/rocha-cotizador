/** Max pasted message length (chars). Safe for client + server. */
export const QUOTE_FROM_TEXT_MAX_CHARS = 6_000;

export const QUOTE_FROM_TEXT_MODEL_DEFAULT = "openai/gpt-4o-mini";

/** Soft rate limit: requests per window per staff user. */
export const QUOTE_FROM_TEXT_RATE_LIMIT = 12;
export const QUOTE_FROM_TEXT_RATE_WINDOW_MS = 10 * 60 * 1000;
