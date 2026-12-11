"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QuoteBuilder } from "@/components/quote/quote-builder";
import {
  CustomerPicker,
  type PickedCustomer,
} from "@/components/admin/customer-picker";
import { QuoteFromTextPanel } from "@/components/admin/quote-from-text-panel";
import { applyPendingAiLinesForCustomer } from "@/lib/quote-from-text/apply-pending-client";
import { useQuoteDraftStore } from "@/stores/quote-draft-store";
import { useModalDraftStore } from "@/stores/modal-draft-store";

/** Keep in sync with `.quote-panel-exit` duration in globals.css */
const QUOTE_CUSTOMER_EXIT_MS = 200;

export function AdminNewQuoteForm({
  orderCutoffHourAr,
  quoteFromTextEnabled = false,
}: {
  orderCutoffHourAr: number;
  quoteFromTextEnabled?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const customer = useModalDraftStore((s) => s.adminNewQuote.customer);
  const focusSearchToken = useModalDraftStore(
    (s) => s.adminNewQuote.focusSearchToken,
  );
  const preloadToken = useModalDraftStore(
    (s) => s.adminNewQuote.preloadToken,
  );
  const gateOpen = useModalDraftStore(
    (s) => s.adminNewQuote.aiCustomerGateOpen,
  );
  const patchAdminNewQuote = useModalDraftStore((s) => s.patchAdminNewQuote);
  const clearDraft = useQuoteDraftStore((s) => s.clear);

  const [exiting, setExiting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const exitGenRef = useRef(0);
  /** When exit finishes, also bump focusSearchToken (confirm-create-new). */
  const focusSearchAfterExitRef = useRef(false);

  function finishCustomerExit() {
    clearDraft();
    const token =
      useModalDraftStore.getState().adminNewQuote.focusSearchToken;
    patchAdminNewQuote({
      customer: null,
      ...(focusSearchAfterExitRef.current
        ? { focusSearchToken: token + 1 }
        : {}),
    });
    focusSearchAfterExitRef.current = false;
    setExiting(false);
  }

  /** Same fade/slide as “Cambiar cliente”; optional focus search after. */
  function beginCustomerExit(options?: { focusSearch?: boolean }) {
    if (!customer || exiting) return;
    focusSearchAfterExitRef.current = options?.focusSearch === true;
    setExiting(true);
  }

  // Soft nav to ?focus=customer (fallback when no onConfirmCreateNew) — clear + focus.
  useEffect(() => {
    if (searchParams.get("focus") !== "customer") return;
    const t = window.setTimeout(() => {
      exitGenRef.current += 1;
      focusSearchAfterExitRef.current = false;
      clearDraft();
      setExiting(false);
      patchAdminNewQuote({
        customer: null,
        focusSearchToken:
          useModalDraftStore.getState().adminNewQuote.focusSearchToken + 1,
      });
      router.replace("/admin/cotizaciones/nueva", { scroll: false });
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to focus query
  }, [searchParams]);

  useEffect(() => {
    if (!exiting) return;

    const gen = ++exitGenRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 0 : QUOTE_CUSTOMER_EXIT_MS + 40;
    const t = window.setTimeout(() => {
      if (gen !== exitGenRef.current) return;
      finishCustomerExit();
    }, delay);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- finish closes over latest refs
  }, [exiting, clearDraft]);

  async function handleCustomerChange(next: PickedCustomer | null) {
    if (next === null) {
      beginCustomerExit();
      return;
    }
    exitGenRef.current += 1;
    focusSearchAfterExitRef.current = false;
    setExiting(false);
    setApplyError(null);

    const pending =
      useModalDraftStore.getState().adminNewQuote.pendingAiLines;
    if (pending.length > 0) {
      const result = await applyPendingAiLinesForCustomer({
        id: next.id,
        code: next.code,
        name: next.name,
        nameNote: next.nameNote,
        priceListName: next.priceListName,
        active: next.active,
      });
      if (!result.ok) {
        setApplyError(result.error);
        // Still set customer so admin can continue manually.
        clearDraft();
        patchAdminNewQuote({
          customer: next,
          pendingAiLines: [],
          aiCustomerGateOpen: false,
        });
      }
      return;
    }

    clearDraft();
    patchAdminNewQuote({ customer: next });
  }

  return (
    <div className="space-y-6">
      <QuoteFromTextPanel enabled={quoteFromTextEnabled} />
      {/* Hide inline picker while blocking gate is open — pick happens in the gate. */}
      {!gateOpen ? (
        <CustomerPicker
          value={customer}
          exiting={exiting}
          onChange={(c) => void handleCustomerChange(c)}
          autoFocusSearch={focusSearchToken > 0}
          focusToken={focusSearchToken}
        />
      ) : null}
      {applyError ? (
        <p className="text-sm text-red-600">{applyError}</p>
      ) : null}
      {customer ? (
        <QuoteBuilder
          key={`${customer.id}:${preloadToken}`}
          customerId={customer.id}
          exiting={exiting}
          onConfirmCreateNew={() => beginCustomerExit({ focusSearch: true })}
          orderCutoffHourAr={orderCutoffHourAr}
        />
      ) : !gateOpen ? (
        <p className="text-sm text-neutral-500">
          Elegí un cliente para armar la cotización con sus precios.
        </p>
      ) : null}
    </div>
  );
}
