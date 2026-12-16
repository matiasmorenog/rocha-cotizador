import { z } from "zod";

/**
 * Structured extraction from free-text email / WhatsApp.
 * Missing fields stay null — model must not invent.
 * productQuery is always the raw mention; productCode only when clearly present
 * or chosen from the catalog list passed in the prompt.
 */
export const quoteFromTextItemSchema = z.object({
  productQuery: z
    .string()
    .min(1)
    .describe("Nombre o código tal como aparece en el mensaje"),
  productCode: z
    .string()
    .nullable()
    .describe("Código de catálogo si está claro; si no, null"),
  qty: z
    .number()
    .positive()
    .nullable()
    .describe("Cantidad pedida; null si no se menciona"),
  orderByUnit: z
    .boolean()
    .nullable()
    .describe(
      "true si pide por unidades/piezas; false si kg; null si no se sabe",
    ),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .nullable()
    .describe("Confianza 0–1 del ítem; null si no aplica"),
  note: z
    .string()
    .nullable()
    .describe("Duda o aclaración breve sobre este ítem"),
});

export const quoteFromTextExtractionSchema = z.object({
  customerCode: z
    .string()
    .nullable()
    .describe("Código de cliente (3 dígitos) si aparece; si no, null"),
  customerName: z
    .string()
    .nullable()
    .describe("Nombre de cliente / comercio si aparece; si no, null"),
  deliveryDate: z
    .string()
    .nullable()
    .describe("Fecha de entrega YYYY-MM-DD si se puede inferir; si no, null"),
  notes: z
    .string()
    .nullable()
    .describe("Observaciones del pedido (horario, detalle); null si no hay"),
  items: z.array(quoteFromTextItemSchema),
  parseNotes: z
    .string()
    .nullable()
    .describe("Notas globales sobre ambigüedades del mensaje"),
});

export type QuoteFromTextExtraction = z.infer<
  typeof quoteFromTextExtractionSchema
>;
export type QuoteFromTextItem = z.infer<typeof quoteFromTextItemSchema>;

/** Request body for POST /api/admin/quotes/from-text */
export const quoteFromTextRequestSchema = z.object({
  text: z.string().min(1),
  /** When set, prices resolve for this customer; AI may still suggest another. */
  customerId: z.string().min(1).optional(),
});

export type QuoteFromTextRequest = z.infer<typeof quoteFromTextRequestSchema>;

/** Matched line ready for quote-draft-store preload. */
export const quoteFromTextMatchedLineSchema = z.object({
  productId: z.string(),
  code: z.string(),
  name: z.string(),
  unitPrice: z.number(),
  qty: z.number().positive(),
  orderByUnit: z.boolean(),
  allowsUnitOrder: z.boolean(),
  confidence: z.number().min(0).max(1).nullable(),
  note: z.string().nullable(),
  matchedFrom: z.string(),
});

/** Near-miss catalog candidates for unmatched mentions (opt-in pick only). */
export const quoteFromTextSuggestionSchema = z.object({
  productId: z.string(),
  code: z.string(),
  name: z.string(),
  /** Deterministic match score (same scale as catalog-match; below auto-match threshold). */
  score: z.number(),
  allowsUnitOrder: z.boolean(),
});

export const quoteFromTextUnmatchedSchema = z.object({
  productQuery: z.string(),
  productCode: z.string().nullable(),
  qty: z.number().nullable(),
  orderByUnit: z.boolean().nullable(),
  note: z.string().nullable(),
  reason: z.string(),
  /** Top near-misses — user must pick; never auto-applied. */
  suggestions: z.array(quoteFromTextSuggestionSchema).default([]),
});

export const quoteFromTextCustomerMatchSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  nameNote: z.string().nullable(),
  priceListName: z.string().nullable(),
  active: z.boolean(),
});

export const quoteFromTextResponseSchema = z.object({
  customer: quoteFromTextCustomerMatchSchema.nullable(),
  /** Raw name from text when no catalog customer matched — for create prefill. */
  suggestedCustomerName: z.string().nullable(),
  deliveryDate: z.string().nullable(),
  notes: z.string().nullable(),
  parseNotes: z.string().nullable(),
  lines: z.array(quoteFromTextMatchedLineSchema),
  unmatched: z.array(quoteFromTextUnmatchedSchema),
});

export type QuoteFromTextResponse = z.infer<typeof quoteFromTextResponseSchema>;
export type QuoteFromTextMatchedLine = z.infer<
  typeof quoteFromTextMatchedLineSchema
>;
export type QuoteFromTextUnmatched = z.infer<
  typeof quoteFromTextUnmatchedSchema
>;
export type QuoteFromTextSuggestion = z.infer<
  typeof quoteFromTextSuggestionSchema
>;
