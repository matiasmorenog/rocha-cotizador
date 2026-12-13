import { generateText, Output, gateway } from "ai";
import {
  quoteFromTextModelId,
} from "@/lib/quote-from-text/flag";
import {
  quoteFromTextExtractionSchema,
  type QuoteFromTextExtraction,
} from "@/lib/quote-from-text/schema";
import {
  formatCatalogForPrompt,
  formatCustomersForPrompt,
} from "@/lib/quote-from-text/catalog-match";

const SYSTEM = `Sos un asistente de Rocha Cotizador (mayorista de embutidos, panadería y varios en Argentina).
Extraés datos de un pedido desde un email o mensaje de WhatsApp del cliente.

Reglas estrictas:
- Nunca inventes productos, códigos, cantidades, fechas ni clientes.
- Si un dato no está en el mensaje, usá null.
- customerCode / customerName: SOLO si el mensaje menciona explícitamente un código o nombre de cliente/comercio. La lista de clientes es solo para validar una mención ya presente — NUNCA elijas un cliente del listado si el mensaje no lo nombra. Si no hay cliente en el texto → ambos null.
- productQuery debe ser el texto del producto tal como lo escribió el cliente.
- productCode solo si el mensaje trae un código claro O si coincide inequívocamente con el catálogo adjunto.
- orderByUnit: true solo si pide unidades/piezas/unidades sueltas; false si habla de kg/kilos; null si no se sabe.
- deliveryDate en YYYY-MM-DD solo si la fecha es clara (relativa a hoy si dice "mañana"/"el lunes", etc.).
- Respuestas en español para notes / parseNotes / note.`;

export type ExtractQuoteFromTextInput = {
  text: string;
  products: Array<{ code: string; name: string }>;
  customers?: Array<{ code: string; name: string }>;
  /** YYYY-MM-DD Argentina "today" for relative dates. */
  todayYmd: string;
};

/**
 * LLM structured extraction via Vercel AI Gateway.
 * Requires AI_GATEWAY_API_KEY (or Vercel OIDC on Vercel).
 */
export async function extractQuoteFromText(
  input: ExtractQuoteFromTextInput,
): Promise<QuoteFromTextExtraction> {
  const catalogBlock = formatCatalogForPrompt(input.products);
  const customersBlock =
    input.customers && input.customers.length > 0
      ? `\n\nClientes (código | nombre):\n${formatCustomersForPrompt(input.customers)}`
      : "";

  const { output } = await generateText({
    model: gateway(quoteFromTextModelId()),
    output: Output.object({
      schema: quoteFromTextExtractionSchema,
      name: "QuoteFromText",
      description: "Campos de cotización extraídos del mensaje del cliente",
    }),
    system: SYSTEM,
    prompt: `Hoy (Argentina): ${input.todayYmd}

Catálogo de productos (código | nombre):
${catalogBlock}
${customersBlock}

Mensaje del cliente:
"""
${input.text}
"""

Extraé la cotización. Campos faltantes = null. No inventes.`,
  });

  if (!output) {
    throw new Error("El modelo no devolvió un objeto estructurado");
  }
  return output;
}
