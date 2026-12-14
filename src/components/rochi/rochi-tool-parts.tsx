"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { applyRochiQuoteDraftProposal } from "@/lib/rochi/apply-quote-client";
import { scheduleRochiHighlight } from "@/lib/rochi/emphasize-target";
import { mapRochiNavigate } from "@/lib/rochi/navigate";
import type { RochiQuoteDraftProposal } from "@/lib/rochi/prepare-quote-draft";
import { useRouteLoading } from "@/lib/route-loading-context";
import { useModalDraftStore } from "@/stores/modal-draft-store";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function RochiQuoteDraftConfirm({
  draft,
}: {
  draft: RochiQuoteDraftProposal;
}) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (denied) {
    return (
      <p className="mt-2 text-xs text-neutral-500">Borrador descartado.</p>
    );
  }
  if (done) {
    return (
      <p className="mt-2 text-xs text-[var(--brand-primary)]">
        Formulario de nueva cotización precargado — revisá y guardá vos.
      </p>
    );
  }

  return (
    <div className="mt-2 rounded-md border border-dashed border-[#b74723]/40 bg-neutral-50/80 p-3 text-xs dark:bg-neutral-900/40">
      <p className="mb-1 font-medium text-neutral-800 dark:text-neutral-100">
        Borrador de cotización
      </p>
      {draft.customer ? (
        <p className="text-neutral-600 dark:text-neutral-300">
          Cliente: {draft.customer.code} · {draft.customer.name}
        </p>
      ) : (
        <p className="text-amber-700 dark:text-amber-300">
          Sin cliente claro — vas a tener que elegir o crear uno.
        </p>
      )}
      <p className="text-neutral-600 dark:text-neutral-300">
        Ítems: {draft.lines.length}
        {draft.unmatched.length > 0
          ? ` · sin match: ${draft.unmatched.length}`
          : ""}
      </p>
      {error ? <p className="mt-1 text-red-600">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const res = await applyRochiQuoteDraftProposal(draft);
            setBusy(false);
            if (!res.ok) {
              setError(res.error);
              return;
            }
            setDone(true);
          }}
        >
          Precargar formulario
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => setDenied(true)}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}

export function useRochiNavigateAction() {
  const router = useRouter();
  const { startLoading } = useRouteLoading();
  const patchAdminNewQuote = useModalDraftStore((s) => s.patchAdminNewQuote);

  return (section: string, target?: string | null) => {
    const mapped = mapRochiNavigate(section, target);
    if ("error" in mapped) {
      return { ok: false as const, error: mapped.error };
    }
    if (mapped.openNewQuoteModal) {
      patchAdminNewQuote({
        open: true,
        sessionActive: true,
      });
      if (!window.location.pathname.startsWith("/admin/cotizaciones")) {
        startLoading(mapped.href);
        router.push(mapped.href);
      }
      scheduleRochiHighlight(mapped.highlightTarget);
      return { ok: true as const, ...mapped };
    }

    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== mapped.href) {
      startLoading(mapped.href);
      router.push(mapped.href);
    }
    scheduleRochiHighlight(mapped.highlightTarget);
    return { ok: true as const, ...mapped };
  };
}

/** Open Nueva cotización + inject text into Pegar mensaje (existing from-text panel). */
export function useRochiOpenQuoteFromText() {
  const router = useRouter();
  const { startLoading } = useRouteLoading();
  const patchAdminNewQuote = useModalDraftStore((s) => s.patchAdminNewQuote);

  return (text: string, opts?: { enabled?: boolean }) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return { ok: false as const, error: "Falta el texto del pedido" };
    }
    if (opts?.enabled === false) {
      return {
        ok: false as const,
        error: "Cotización desde texto no está habilitada",
      };
    }

    const token =
      useModalDraftStore.getState().adminNewQuote.quoteFromTextPrefillToken + 1;
    patchAdminNewQuote({
      open: true,
      sessionActive: true,
      quoteFromTextPrefill: trimmed,
      quoteFromTextPrefillToken: token,
    });

    const href = "/admin/cotizaciones";
    if (!window.location.pathname.startsWith("/admin/cotizaciones")) {
      startLoading(href);
      router.push(href);
    }
    scheduleRochiHighlight("quote-from-text");
    return {
      ok: true as const,
      href,
      highlightTarget: "quote-from-text" as const,
      openNewQuoteModal: true as const,
    };
  };
}

export function asQuoteDraftProposal(
  output: unknown,
): RochiQuoteDraftProposal | null {
  if (!isRecord(output)) return null;
  if (output.requiresConfirmation !== true) return null;
  if (!Array.isArray(output.lines)) return null;
  return output as RochiQuoteDraftProposal;
}
