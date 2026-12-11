"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { UserPlus } from "lucide-react";
import {
  CustomerPicker,
  type PickedCustomer,
} from "@/components/admin/customer-picker";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useIsClient } from "@/hooks/use-is-client";
import {
  applyPendingAiLinesForCustomer,
  discardPendingAiLines,
} from "@/lib/quote-from-text/apply-pending-client";
import { useModalDraftStore } from "@/stores/modal-draft-store";

/**
 * Blocking step when AI found items but no customer.
 * Must pick an existing customer or open create-new — then re-price lines.
 */
export function QuoteFromTextCustomerGate() {
  const isClient = useIsClient();
  const open = useModalDraftStore((s) => s.adminNewQuote.aiCustomerGateOpen);
  const pendingCount = useModalDraftStore(
    (s) => s.adminNewQuote.pendingAiLines.length,
  );
  const nameHint = useModalDraftStore(
    (s) => s.adminNewQuote.pendingCustomerNameHint,
  );
  const customerCreateOpen = useModalDraftStore((s) => s.customerCreate.open);
  const patchCustomerCreate = useModalDraftStore((s) => s.patchCustomerCreate);
  const clearCustomerCreate = useModalDraftStore((s) => s.clearCustomerCreate);

  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hide under “Nuevo cliente” (same portal stack); pending stays until apply/cancel.
  if (!isClient || !open || pendingCount === 0 || customerCreateOpen) {
    return null;
  }

  async function onPick(next: PickedCustomer | null) {
    if (!next || applying) return;
    setApplying(true);
    setError(null);
    const result = await applyPendingAiLinesForCustomer({
      id: next.id,
      code: next.code,
      name: next.name,
      nameNote: next.nameNote,
      priceListName: next.priceListName,
      active: next.active,
    });
    setApplying(false);
    if (!result.ok) {
      setError(result.error);
    }
  }

  function openCreateCustomer() {
    clearCustomerCreate();
    patchCustomerCreate({
      open: true,
      sessionActive: true,
      name: nameHint?.trim() ?? "",
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="presentation"
    >
      <div className="absolute inset-0 bg-black/50" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-from-text-gate-title"
        className="relative z-[1] flex w-full max-w-lg flex-col overflow-hidden rounded-t-lg border border-neutral-200 bg-white shadow-lg sm:rounded-lg"
      >
        <div className="border-b border-neutral-200 px-4 py-3 sm:px-5">
          <h2
            id="quote-from-text-gate-title"
            className="text-base font-semibold text-neutral-900"
          >
            Elegí un cliente para aplicar el pedido
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Se detectaron {pendingCount} ítem
            {pendingCount === 1 ? "" : "s"} en el mensaje, pero no un cliente
            del catálogo. Los precios se cargan con la lista del cliente que
            elijas — no se usan precios base.
          </p>
          {nameHint ? (
            <p className="mt-2 text-sm text-neutral-700">
              Nombre mencionado:{" "}
              <span className="font-medium">{nameHint}</span>
            </p>
          ) : null}
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5">
          {applying ? (
            <p className="flex items-center gap-2 text-sm text-neutral-600">
              <Spinner />
              Aplicando precios del cliente…
            </p>
          ) : (
            <CustomerPicker value={null} onChange={(c) => void onPick(c)} />
          )}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            disabled={applying}
            onClick={() => {
              discardPendingAiLines();
              setError(null);
            }}
          >
            Cancelar interpretación
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={applying}
            onClick={openCreateCustomer}
          >
            <UserPlus className="mr-1.5 h-4 w-4" aria-hidden />
            Crear cliente nuevo
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
