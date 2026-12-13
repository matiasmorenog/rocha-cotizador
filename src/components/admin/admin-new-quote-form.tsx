"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus } from "lucide-react";
import { QuoteBuilder } from "@/components/quote/quote-builder";
import {
  CustomerPicker,
  type PickedCustomer,
} from "@/components/admin/customer-picker";
import { QuoteFromTextPanel } from "@/components/admin/quote-from-text-panel";
import { Button } from "@/components/ui/button";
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
  const pendingAiCount = useModalDraftStore(
    (s) => s.adminNewQuote.pendingAiLines.length,
  );
  const customerAttentionToken = useModalDraftStore(
    (s) => s.adminNewQuote.customerAttentionToken,
  );
  const pendingCustomerNameHint = useModalDraftStore(
    (s) => s.adminNewQuote.pendingCustomerNameHint,
  );
  const patchAdminNewQuote = useModalDraftStore((s) => s.patchAdminNewQuote);
  const patchCustomerCreate = useModalDraftStore((s) => s.patchCustomerCreate);
  const clearCustomerCreate = useModalDraftStore((s) => s.clearCustomerCreate);
  const clearDraft = useQuoteDraftStore((s) => s.clear);

  const needsCustomerForAi = pendingAiCount > 0 && !customer;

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
          pendingCustomerNameHint: null,
        });
      }
      return;
    }

    clearDraft();
    patchAdminNewQuote({ customer: next });
  }

  function openCreateCustomer() {
    clearCustomerCreate();
    patchCustomerCreate({
      open: true,
      sessionActive: true,
      name: pendingCustomerNameHint?.trim() ?? "",
    });
  }

  return (
    <div className="space-y-6">
      <QuoteFromTextPanel enabled={quoteFromTextEnabled} />
      <div className="space-y-2">
        {needsCustomerForAi ? (
          <p
            className="text-sm font-medium text-[var(--brand-primary)]"
            role="status"
          >
            {pendingAiCount} ítem{pendingAiCount === 1 ? "" : "s"} detectado
            {pendingAiCount === 1 ? "" : "s"} sin cliente en el mensaje. Usá el
            buscador de abajo o creá uno nuevo.
            {pendingCustomerNameHint ? (
              <>
                {" "}
                Mención:{" "}
                <span className="font-semibold">{pendingCustomerNameHint}</span>
              </>
            ) : null}
          </p>
        ) : null}
        <CustomerPicker
          value={customer}
          exiting={exiting}
          onChange={(c) => void handleCustomerChange(c)}
          autoFocusSearch={focusSearchToken > 0 || needsCustomerForAi}
          focusToken={focusSearchToken}
          attention={needsCustomerForAi}
          attentionToken={customerAttentionToken}
        />
        {needsCustomerForAi ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={openCreateCustomer}
            >
              <UserPlus className="mr-1.5 h-4 w-4" aria-hidden />
              Crear cliente nuevo
            </Button>
          </div>
        ) : null}
      </div>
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
      ) : (
        <p className="text-sm text-neutral-500">
          {needsCustomerForAi
            ? "Cuando elijas el cliente, se cargan los ítems con su lista de precios."
            : "Elegí un cliente para armar la cotización con sus precios."}
        </p>
      )}
    </div>
  );
}
