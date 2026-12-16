/**
 * Re-price pending AI lines with a customer's effective list.
 * Never trust stashed basePrice from a no-customer interpret.
 */

export type PendingAiLineInput = {
  productId: string;
  code: string;
  name: string;
  qty: number;
  orderByUnit: boolean;
  allowsUnitOrder: boolean;
};

export type PricedAiLine = PendingAiLineInput & { unitPrice: number };

/**
 * Apply unitPrices map (keyed by product **code**, same as catalog API).
 * Missing code → leave out (caller treats as error / skip).
 */
export function pricePendingAiLines(
  lines: readonly PendingAiLineInput[],
  unitPricesByCode: Readonly<Record<string, number>>,
): { priced: PricedAiLine[]; missingCodes: string[] } {
  const priced: PricedAiLine[] = [];
  const missingCodes: string[] = [];

  for (const line of lines) {
    const raw = unitPricesByCode[line.code];
    if (raw == null || !Number.isFinite(raw)) {
      missingCodes.push(line.code);
      continue;
    }
    priced.push({
      productId: line.productId,
      code: line.code,
      name: line.name,
      qty: line.qty,
      orderByUnit: line.orderByUnit,
      allowsUnitOrder: line.allowsUnitOrder,
      unitPrice: raw,
    });
  }

  return { priced, missingCodes };
}
