"use client";

import { pricePendingAiLines } from "@/lib/quote-from-text/price-pending-lines";
import type { RochiQuoteDraftProposal } from "@/lib/rochi/prepare-quote-draft";
import {
  useModalDraftStore,
  type AdminNewQuoteAiLine,
  type AdminNewQuoteCustomer,
} from "@/stores/modal-draft-store";
import { useCustomerQuotePreloadStore } from "@/stores/customer-quote-preload-store";
import { useQuoteDraftStore } from "@/stores/quote-draft-store";

/**
 * After user confirms in Rochi chat: open Nueva cotización and preload lines.
 * Same #174 rule — no unitPrice stash without customer; gate if needed.
 */
export async function applyRochiQuoteDraftProposal(
  draft: RochiQuoteDraftProposal,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const patchAdminNewQuote = useModalDraftStore.getState().patchAdminNewQuote;
  const clearDraft = useQuoteDraftStore.getState().clear;
  const addOrUpdate = useQuoteDraftStore.getState().addOrUpdate;

  clearDraft();

  const aiLines: AdminNewQuoteAiLine[] = draft.lines.map((line) => ({
    productId: line.productId,
    code: line.code,
    name: line.name,
    qty: line.qty,
    orderByUnit: line.orderByUnit,
    allowsUnitOrder: line.allowsUnitOrder,
  }));

  const customer: AdminNewQuoteCustomer | null = draft.customer
    ? {
        id: draft.customer.id,
        code: draft.customer.code,
        name: draft.customer.name,
        nameNote: draft.customer.nameNote,
        priceListName: draft.customer.priceListName,
        active: draft.customer.active,
      }
    : null;

  const token =
    useModalDraftStore.getState().adminNewQuote.preloadToken + 1;

  patchAdminNewQuote({
    open: true,
    sessionActive: true,
    preloadToken: token,
    preloadNotes: draft.notes,
    preloadDeliveryDate: draft.deliveryDate,
    suggestedProductIds: aiLines.map((l) => l.productId),
    aiHint: draft.parseNotes,
  });

  if (customer) {
    const res = await fetch(
      `/api/products/catalog?customerId=${encodeURIComponent(customer.id)}`,
    );
    const data = (await res.json().catch(() => ({}))) as {
      unitPrices?: Record<string, number>;
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        error: data.error ?? "No se pudieron cargar los precios del cliente",
      };
    }
    const { priced, missingCodes } = pricePendingAiLines(
      aiLines,
      data.unitPrices ?? {},
    );
    for (const line of priced) {
      addOrUpdate(line);
    }
    patchAdminNewQuote({
      customer,
      pendingAiLines: [],
      pendingCustomerNameHint: null,
      suggestedProductIds: priced.map((l) => l.productId),
    });
    if (priced.length === 0 && aiLines.length > 0) {
      return {
        ok: false,
        error:
          missingCodes.length > 0
            ? `Sin precios para: ${missingCodes.join(", ")}`
            : "No hay ítems para aplicar",
      };
    }
    return { ok: true };
  }

  if (aiLines.length > 0) {
    const draftState = useModalDraftStore.getState().adminNewQuote;
    // Same #174 pattern: emphasize CustomerPicker — no second gate modal.
    patchAdminNewQuote({
      customer: null,
      pendingAiLines: aiLines,
      pendingCustomerNameHint: draft.suggestedCustomerName,
      focusSearchToken: draftState.focusSearchToken + 1,
      customerAttentionToken: draftState.customerAttentionToken + 1,
    });
    return { ok: true };
  }

  return {
    ok: false,
    error:
      draft.unmatched.length > 0
        ? "Hay ítems sin match — revisá el mensaje o cargá a mano."
        : "No se detectaron ítems para precargar.",
  };
}

/**
 * Customer side: confirmed draft → Cotizar draft lines. Prices re-read from
 * the customer's own catalog API (session-scoped), never from the chat payload.
 */
export async function applyRochiCustomerQuoteDraft(
  draft: RochiQuoteDraftProposal,
): Promise<{ ok: true } | { ok: false; error: string; loaded?: boolean }> {
  const res = await fetch("/api/products/catalog");
  const data = (await res.json().catch(() => ({}))) as {
    unitPrices?: Record<string, number>;
    error?: string;
  };
  if (!res.ok) {
    return {
      ok: false,
      error: data.error ?? "No se pudieron cargar tus precios",
    };
  }

  const { priced, missingCodes } = pricePendingAiLines(
    draft.lines.map((line) => ({
      productId: line.productId,
      code: line.code,
      name: line.name,
      qty: line.qty,
      orderByUnit: line.orderByUnit,
      allowsUnitOrder: line.allowsUnitOrder,
    })),
    data.unitPrices ?? {},
  );
  if (priced.length === 0) {
    return { ok: false, error: "Ningún producto del borrador está en tu catálogo" };
  }

  const { clear, addOrUpdate } = useQuoteDraftStore.getState();
  clear();
  for (const line of priced) {
    addOrUpdate(line);
  }
  useCustomerQuotePreloadStore.getState().preload({
    deliveryDate: draft.deliveryDate,
    notes: draft.notes,
  });
  if (missingCodes.length > 0) {
    return {
      ok: false,
      error: `Cargué el resto; no encontré: ${missingCodes.join(", ")}`,
      loaded: true,
    };
  }
  return { ok: true };
}
