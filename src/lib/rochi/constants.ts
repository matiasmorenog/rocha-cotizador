/** Max user message length (chars). Safe for client + server. */
export const ROCHI_MAX_CHARS = 4_000;

/** Cheap default model via AI Gateway (vision-capable for photo orders). */
export const ROCHI_MODEL_DEFAULT = "openai/gpt-4o-mini";

/**
 * Soft rate limit: requests per window, per user. A tool call costs 2
 * requests (call + follow-up), so 40 ≈ 20 questions per staff user.
 */
export const ROCHI_RATE_LIMIT = 40;
/** Customers: lower — many accounts, each with its own bucket. */
export const ROCHI_CUSTOMER_RATE_LIMIT = 20;
export const ROCHI_RATE_WINDOW_MS = 10 * 60 * 1000;

/** Max tool-loop steps per chat turn (vision + prepareQuoteDraft needs headroom). */
export const ROCHI_MAX_STEPS = 8;

export const ROCHI_ACCENT = "#b74723";

export {
  ROCHI_ATTACHMENT_MAX_BYTES,
  ROCHI_ATTACHMENT_MAX_COUNT,
  ROCHI_IMAGE_MEDIA_TYPES,
} from "@/lib/rochi/attachments";

/**
 * Empty-state welcome (UI only). Keep in sync with tools on this tip:
 * navigate+highlight, text-to-quote, photo orders, search, alternatives,
 * queryAppData. Price RAG still separate (#185).
 */
export const ROCHI_WELCOME_LINES = [
  "¡Hola! Soy Rochi.",
  "Pedime que te lleve a una sección del admin (clientes, productos, stock, cotizaciones, listas, config…) y te señalo el control: filtros, búsqueda, Excel, métricas, alta…",
  "Si me pegás un pedido o una foto, te armo la cotización (y te sugiero alternativas si algún ítem no matchea). También busco clientes o productos, y te cuento cosas de cotizaciones: cuántas hay, la última de un cliente o una por número.",
  "¿En qué te ayudo?",
] as const;

/** Customer-side welcome — only what the customer tools can do. */
export const ROCHI_CUSTOMER_WELCOME_LINES = [
  "¡Hola! Soy Rochi.",
  "Si me pegás tu pedido o me mandás una foto, te armo la cotización para que la revises y la envíes.",
  "También te busco productos con tu precio, te cuento de tus remitos y te llevo a cualquier sección de tu cuenta.",
  "¿En qué te ayudo?",
] as const;
