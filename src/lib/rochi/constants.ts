/** Max user message length (chars). Safe for client + server. */
export const ROCHI_MAX_CHARS = 4_000;

/** Cheap default model via AI Gateway. */
export const ROCHI_MODEL_DEFAULT = "openai/gpt-4o-mini";

/** Soft rate limit: requests per window per staff user. */
export const ROCHI_RATE_LIMIT = 20;
export const ROCHI_RATE_WINDOW_MS = 10 * 60 * 1000;

/** Max tool-loop steps per chat turn. */
export const ROCHI_MAX_STEPS = 6;

export const ROCHI_ACCENT = "#b74723";
