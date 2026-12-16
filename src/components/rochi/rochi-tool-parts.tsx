"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatPrice, formatQty } from "@/lib/utils";
import { matchedLineFromSuggestion } from "@/lib/quote-from-text/catalog-match";
import type {
  QuoteFromTextMatchedLine,
  QuoteFromTextSuggestion,
  QuoteFromTextUnmatched,
} from "@/lib/quote-from-text/schema";
import {
  applyRochiCustomerQuoteDraft,
  applyRochiQuoteDraftProposal,
} from "@/lib/rochi/apply-quote-client";
import { mapRochiCustomerNavigate } from "@/lib/rochi/customer-navigate";
import { scheduleRochiHighlight } from "@/lib/rochi/emphasize-target";
import { mapRochiNavigate } from "@/lib/rochi/navigate";
import type { RochiQuoteDraftProposal } from "@/lib/rochi/prepare-quote-draft";
import { useRouteLoading } from "@/lib/route-loading-context";
import { useModalDraftStore } from "@/stores/modal-draft-store";
import type { CustomerModuleSession } from "@/types/auth";

export type RochiVariant = "admin" | "customer";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function RochiQuoteDraftConfirm({
  draft,
  variant = "admin",
}: {
  draft: RochiQuoteDraftProposal;
  variant?: RochiVariant;
}) {
  const router = useRouter();
  const { startLoading } = useRouteLoading();
  const isCustomer = variant === "customer";
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<QuoteFromTextMatchedLine[]>(draft.lines);
  const [unmatched, setUnmatched] = useState<QuoteFromTextUnmatched[]>(
    draft.unmatched,
  );

  const workingDraft = useMemo(
    () => ({ ...draft, lines, unmatched }),
    [draft, lines, unmatched],
  );

  function acceptSuggestion(
    unmatchedItem: QuoteFromTextUnmatched,
    suggestion: QuoteFromTextSuggestion,
  ) {
    const unitPrice =
      draft.lines.find((l) => l.productId === suggestion.productId)
        ?.unitPrice ?? 0;
    const line = matchedLineFromSuggestion({
      unmatched: unmatchedItem,
      suggestion,
      unitPrice,
    });
    setLines((prev) => {
      const key = `${line.productId}:${line.orderByUnit ? "u" : "k"}`;
      const existing = prev.find(
        (l) => `${l.productId}:${l.orderByUnit ? "u" : "k"}` === key,
      );
      if (existing) {
        return prev.map((l) =>
          l === existing ? { ...l, qty: l.qty + line.qty } : l,
        );
      }
      return [...prev, line];
    });
    setUnmatched((prev) =>
      prev.filter((row) => row.productQuery !== unmatchedItem.productQuery),
    );
  }

  if (denied) {
    return (
      <p className="mt-2 text-xs text-neutral-500">Borrador descartado.</p>
    );
  }
  if (done) {
    return (
      <p className="mt-2 text-xs text-[var(--brand-primary)]">
        {isCustomer
          ? "Te lo cargué en Cotizar — revisalo y envialo vos."
          : "Formulario de nueva cotización precargado — revisá y guardá vos."}
      </p>
    );
  }

  return (
    <div className="rochi-quote-draft-card mt-2.5 rounded-lg border border-[color-mix(in_srgb,var(--brand-latte)_40%,transparent)] bg-[color-mix(in_srgb,var(--brand-latte)_14%,#fffaf6)] px-3.5 py-3 text-xs dark:border-[color-mix(in_srgb,var(--brand-latte)_28%,#374955)] dark:bg-[color-mix(in_srgb,var(--brand-latte)_12%,#2a3942)]">
      <p className="text-[13px] font-semibold leading-snug text-neutral-900 dark:text-neutral-50">
        Borrador de cotización
      </p>
      <div className="mt-2 space-y-1 leading-relaxed text-neutral-600 dark:text-neutral-300">
        {isCustomer ? null : workingDraft.customer ? (
          <p>
            <span className="text-neutral-500 dark:text-neutral-400">
              Cliente
            </span>
            <span className="mx-1.5 text-neutral-300 dark:text-neutral-600">
              ·
            </span>
            {workingDraft.customer.code} {workingDraft.customer.name}
          </p>
        ) : (
          <p className="text-amber-800 dark:text-amber-200">
            Sin cliente claro — vas a tener que elegir o crear uno.
          </p>
        )}
      </div>
      <RochiDraftLines lines={lines} showPrices={isCustomer} />
      {unmatched.length > 0 ? (
        <p className="mt-2 text-neutral-600 dark:text-neutral-300">
          Sin match: {unmatched.length}
        </p>
      ) : null}
      {unmatched.length > 0 ? (
        <ul className="mt-2 space-y-2 text-neutral-700 dark:text-neutral-200">
          {unmatched.map((u, i) => (
            <li key={`${u.productQuery}-${i}`}>
              <p>
                Sin match: <span className="font-medium">{u.productQuery}</span>
                {u.qty != null ? ` · ${u.qty}` : ""}
              </p>
              {(u.suggestions?.length ?? 0) > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="text-[10px] text-neutral-500">¿Quizás:</span>
                  {u.suggestions!.map((s) => (
                    <Button
                      key={s.productId}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-6 px-1.5 text-[10px]"
                      disabled={busy}
                      onClick={() => acceptSuggestion(u, s)}
                    >
                      {s.code} · {s.name}
                    </Button>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="mt-2 text-red-600">{error}</p> : null}
      <div className="mt-3 flex flex-row flex-nowrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          className="shrink-0 whitespace-nowrap"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const res = isCustomer
              ? await applyRochiCustomerQuoteDraft(workingDraft)
              : await applyRochiQuoteDraftProposal(workingDraft);
            setBusy(false);
            const loaded = res.ok || ("loaded" in res && res.loaded === true);
            if (isCustomer && loaded && window.location.pathname !== "/cotizar") {
              startLoading("/cotizar");
              router.push("/cotizar");
            }
            if (!res.ok) {
              setError(res.error);
              return;
            }
            setDone(true);
          }}
        >
          {isCustomer ? "Cargar en Cotizar" : "Cotizar"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="shrink-0 whitespace-nowrap"
          disabled={busy}
          onClick={() => setDenied(true)}
        >
          Descartar
        </Button>
      </div>
    </div>
  );
}

/** "kg" for weighable products ordered by weight; units otherwise. */
function draftLineUnit(line: QuoteFromTextMatchedLine): string {
  return line.allowsUnitOrder && !line.orderByUnit ? "kg" : "u.";
}

/**
 * What the draft will load. Prices only on the customer side: there they are
 * the customer's own list; admin drafts may not have a customer yet.
 */
function RochiDraftLines({
  lines,
  showPrices,
}: {
  lines: readonly QuoteFromTextMatchedLine[];
  showPrices: boolean;
}) {
  if (lines.length === 0) {
    return (
      <p className="mt-2 text-neutral-600 dark:text-neutral-300">
        No encontré productos del catálogo en el pedido.
      </p>
    );
  }

  // Unit-count lines of weighable products are priced after weighing.
  const priced = lines.filter((l) => !l.orderByUnit && l.unitPrice > 0);
  const total = priced.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const partial = priced.length < lines.length;

  return (
    <div className="mt-2">
      <ul className="divide-y divide-[color-mix(in_srgb,var(--brand-latte)_30%,transparent)] text-[13px] text-neutral-800 dark:text-neutral-100">
        {lines.map((line) => (
          <li
            key={`${line.productId}:${line.orderByUnit ? "u" : "k"}`}
            className="flex items-baseline justify-between gap-3 py-1.5"
          >
            <span className="min-w-0">
              <span className="font-medium tabular-nums">
                {formatQty(line.qty)} {draftLineUnit(line)}
              </span>{" "}
              {line.name}
            </span>
            {showPrices ? (
              <span className="shrink-0 tabular-nums text-neutral-600 dark:text-neutral-300">
                {line.orderByUnit
                  ? "a pesar"
                  : line.unitPrice > 0
                    ? formatPrice(line.unitPrice * line.qty)
                    : "—"}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {showPrices && priced.length > 0 ? (
        <p className="mt-1.5 flex items-baseline justify-between gap-3 border-t border-[color-mix(in_srgb,var(--brand-latte)_40%,transparent)] pt-1.5 text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
          <span>{partial ? "Total estimado (sin ítems a pesar)" : "Total estimado"}</span>
          <span className="tabular-nums">{formatPrice(total)}</span>
        </p>
      ) : null}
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

/** Customer side: only customer routes, stock gated by the account's modules. */
export function useRochiCustomerNavigateAction(
  modules: readonly CustomerModuleSession[],
) {
  const router = useRouter();
  const { startLoading } = useRouteLoading();

  return (section: string) => {
    const mapped = mapRochiCustomerNavigate(section, modules);
    if ("error" in mapped) {
      return { ok: false as const, error: mapped.error };
    }
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== mapped.href) {
      startLoading(mapped.href);
      router.push(mapped.href);
    }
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
        error:
          "Pegar mensaje (QUOTE_FROM_TEXT) está apagado. Usá prepareQuoteDraft con el mismo texto, o pedile a un admin que active QUOTE_FROM_TEXT_ENABLED.",
        fallback: "prepareQuoteDraft" as const,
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
