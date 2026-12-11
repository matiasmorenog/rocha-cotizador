"use client";

import { pricePendingAiLines } from "@/lib/quote-from-text/price-pending-lines";
import {
  useModalDraftStore,
  type AdminNewQuoteCustomer,
} from "@/stores/modal-draft-store";
import { useQuoteDraftStore } from "@/stores/quote-draft-store";

type CatalogPricesResponse = {
  unitPrices?: Record<string, number>;
  error?: string;
};

/**
 * Fetch customer list prices and apply pending AI lines to the quote draft.
 * Clears the customer gate. Does not invent prices.
 */
export async function applyPendingAiLinesForCustomer(
  customer: AdminNewQuoteCustomer,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const pending = useModalDraftStore.getState().adminNewQuote.pendingAiLines;
  if (pending.length === 0) {
    useModalDraftStore.getState().patchAdminNewQuote({
      customer,
      aiCustomerGateOpen: false,
      pendingCustomerNameHint: null,
    });
    return { ok: true };
  }

  const res = await fetch(
    `/api/products/catalog?customerId=${encodeURIComponent(customer.id)}`,
  );
  const data = (await res.json().catch(() => ({}))) as CatalogPricesResponse;
  if (!res.ok) {
    return {
      ok: false,
      error: data.error ?? "No se pudieron cargar los precios del cliente",
    };
  }

  const unitPrices = data.unitPrices ?? {};
  const { priced, missingCodes } = pricePendingAiLines(pending, unitPrices);
  if (priced.length === 0) {
    return {
      ok: false,
      error:
        missingCodes.length > 0
          ? `Sin precios para: ${missingCodes.join(", ")}`
          : "No hay ítems para aplicar",
    };
  }

  useQuoteDraftStore.getState().clear();
  const addOrUpdate = useQuoteDraftStore.getState().addOrUpdate;
  for (const line of priced) {
    addOrUpdate(line);
  }

  const token =
    useModalDraftStore.getState().adminNewQuote.preloadToken + 1;
  useModalDraftStore.getState().patchAdminNewQuote({
    customer,
    pendingAiLines: [],
    aiCustomerGateOpen: false,
    pendingCustomerNameHint: null,
    preloadToken: token,
    suggestedProductIds: priced.map((l) => l.productId),
  });

  return { ok: true };
}

export function discardPendingAiLines(): void {
  useModalDraftStore.getState().patchAdminNewQuote({
    pendingAiLines: [],
    aiCustomerGateOpen: false,
    pendingCustomerNameHint: null,
    suggestedProductIds: [],
    aiHint: null,
  });
}
