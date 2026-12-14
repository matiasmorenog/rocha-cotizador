"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { matchedLineFromSuggestion } from "@/lib/quote-from-text/catalog-match";
import type {
  QuoteFromTextMatchedLine,
  QuoteFromTextSuggestion,
  QuoteFromTextUnmatched,
} from "@/lib/quote-from-text/schema";
import { applyRochiQuoteDraftProposal } from "@/lib/rochi/apply-quote-client";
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
        ?.unitPrice ??
      // Prefer base-ish price already on other matched lines; else 0 → client reprice.
      0;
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
        Formulario de nueva cotización precargado — revisá y guardá vos.
      </p>
    );
  }

  return (
    <div className="mt-2 rounded-md border border-dashed border-[#b74723]/40 bg-neutral-50/80 p-3 text-xs dark:bg-neutral-900/40">
      <p className="mb-1 font-medium text-neutral-800 dark:text-neutral-100">
        Borrador de cotización
      </p>
      {workingDraft.customer ? (
        <p className="text-neutral-600 dark:text-neutral-300">
          Cliente: {workingDraft.customer.code} · {workingDraft.customer.name}
        </p>
      ) : (
        <p className="text-amber-700 dark:text-amber-300">
          Sin cliente claro — vas a tener que elegir o crear uno.
        </p>
      )}
      <p className="text-neutral-600 dark:text-neutral-300">
        Ítems: {lines.length}
        {unmatched.length > 0 ? ` · sin match: ${unmatched.length}` : ""}
      </p>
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
      {error ? <p className="mt-1 text-red-600">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const res = await applyRochiQuoteDraftProposal(workingDraft);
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

  return (section: string) => {
    const mapped = mapRochiNavigate(section);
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
      return { ok: true as const, ...mapped };
    }
    startLoading(mapped.href);
    router.push(mapped.href);
    return { ok: true as const, ...mapped };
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
