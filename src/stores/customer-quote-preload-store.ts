"use client";

import { create } from "zustand";

/**
 * One-shot preload for the customer's Cotizar form (Rochi draft → form).
 * Not persisted: lines live in quote-draft-store; this only carries the
 * delivery date / notes and a token that remounts the builder.
 */
type CustomerQuotePreloadState = {
  token: number;
  deliveryDate: string | null;
  notes: string | null;
  preload: (next: { deliveryDate: string | null; notes: string | null }) => void;
};

export const useCustomerQuotePreloadStore = create<CustomerQuotePreloadState>()(
  (set) => ({
    token: 0,
    deliveryDate: null,
    notes: null,
    preload: ({ deliveryDate, notes }) =>
      set((s) => ({ token: s.token + 1, deliveryDate, notes })),
  }),
);
