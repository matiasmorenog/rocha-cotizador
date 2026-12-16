/**
 * Heuristic: message looks like a pasted order (items + quantities).
 * Pure — used to force openQuoteFromText / prepareQuoteDraft handoff.
 */

const QTY_UNIT =
  /\b\d+([.,]\d+)?\s*(kg|kgs|kilos?|g|gr|gramos?|u(n(id(ades?)?)?)?|packs?|cajas?|latas?|docenas?)\b/i;
const QTY_X = /\b\d+\s*[x×]\s*\w+/i;
const LIST_LINE = /(?:^|\n)\s*[-*•]?\s*.+\s+\d+([.,]\d+)?\s*(kg|u|un|x)?\b/im;

export function looksLikePedidoText(raw: string): boolean {
  const text = raw.trim();
  if (text.length < 12) return false;

  const hasQty = QTY_UNIT.test(text) || QTY_X.test(text) || LIST_LINE.test(text);
  if (!hasQty) return false;

  // Avoid triggering on pure nav questions that mention a number.
  const navOnly =
    /^(necesito|quiero|llevame|abr[ií]|ir a|cambiar|buscar)\b/i.test(text) &&
    !/\n/.test(text) &&
    text.length < 80;
  if (navOnly && !QTY_UNIT.test(text)) return false;

  return true;
}

/** Extract plain text from the last user UI message parts. */
export function lastUserTextFromParts(
  parts: Array<{ type: string; text?: string }> | undefined,
): string {
  if (!parts?.length) return "";
  return parts
    .filter((p) => p.type === "text" && typeof p.text === "string")
    .map((p) => p.text as string)
    .join("");
}
