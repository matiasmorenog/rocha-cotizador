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

/**
 * Empty-state welcome (UI only). Keep in sync with tools on this branch tip:
 * navigate + highlight, text-to-quote, search, queryAppData (quotes/customers).
 * Not on #184 tip: price RAG (#185), unmatched alternatives (#182 on development).
 */
export const ROCHI_WELCOME_LINES = [
  "¡Hola! Soy Rochi.",
  "Pedime que te lleve a una sección del admin (clientes, productos, stock, cotizaciones, listas, config…) y te señalo el control: filtros, búsqueda, Excel, métricas, alta…",
  "Si me pegás un pedido de WhatsApp o un texto, te armo la cotización. También busco clientes o productos, y te cuento cosas de cotizaciones: cuántas hay, la última de un cliente o una por número.",
  "¿En qué te ayudo?",
] as const;
