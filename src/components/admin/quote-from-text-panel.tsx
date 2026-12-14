"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import { cn } from "@/lib/utils";
import { useQuoteDraftStore } from "@/stores/quote-draft-store";
import { useModalDraftStore } from "@/stores/modal-draft-store";
import type { QuoteFromTextResponse } from "@/lib/quote-from-text/schema";
import { QUOTE_FROM_TEXT_MAX_CHARS } from "@/lib/quote-from-text/constants";

type QuoteFromTextPanelProps = {
  /** When false, render nothing (feature flag off). */
  enabled: boolean;
};

export function QuoteFromTextPanel({ enabled }: QuoteFromTextPanelProps) {
  const customer = useModalDraftStore((s) => s.adminNewQuote.customer);
  const pendingAiCount = useModalDraftStore(
    (s) => s.adminNewQuote.pendingAiLines.length,
  );
  const quoteFromTextPrefill = useModalDraftStore(
    (s) => s.adminNewQuote.quoteFromTextPrefill,
  );
  const quoteFromTextPrefillToken = useModalDraftStore(
    (s) => s.adminNewQuote.quoteFromTextPrefillToken,
  );
  const patchAdminNewQuote = useModalDraftStore((s) => s.patchAdminNewQuote);
  const clearDraft = useQuoteDraftStore((s) => s.clear);
  const addOrUpdate = useQuoteDraftStore((s) => s.addOrUpdate);

  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unmatched, setUnmatched] = useState<
    QuoteFromTextResponse["unmatched"]
  >([]);
  const [parseNotes, setParseNotes] = useState<string | null>(null);
  const awaitingCustomer = pendingAiCount > 0 && !customer;
  const lastPrefillTokenRef = useRef(0);
  const textRef = useRef(text);
  textRef.current = text;

  async function interpret(rawText?: string) {
    const trimmed = (rawText ?? textRef.current).trim();
    if (!trimmed) {
      setError("Pegá el mensaje del cliente.");
      return;
    }
    if (trimmed.length > QUOTE_FROM_TEXT_MAX_CHARS) {
      setError(
        `El mensaje supera ${QUOTE_FROM_TEXT_MAX_CHARS} caracteres. Acortalo un poco.`,
      );
      return;
    }

    setLoading(true);
    setError(null);
    setUnmatched([]);
    setParseNotes(null);

    try {
      const res = await fetch("/api/admin/quotes/from-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          ...(customer?.id ? { customerId: customer.id } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as QuoteFromTextResponse & {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "No se pudo interpretar el mensaje");
        return;
      }

      clearDraft();

      // Never stash unitPrice — re-price after customer is known.
      const aiLines = data.lines.map((line) => ({
        productId: line.productId,
        code: line.code,
        name: line.name,
        qty: line.qty,
        orderByUnit: line.orderByUnit,
        allowsUnitOrder: line.allowsUnitOrder,
      }));

      const nextCustomer =
        data.customer && !customer
          ? {
              id: data.customer.id,
              code: data.customer.code,
              name: data.customer.name,
              nameNote: data.customer.nameNote,
              priceListName: data.customer.priceListName,
              active: data.customer.active,
            }
          : null;

      const effectiveCustomer = customer ?? nextCustomer;
      const draft = useModalDraftStore.getState().adminNewQuote;
      const token = draft.preloadToken + 1;

      setUnmatched(data.unmatched ?? []);
      setParseNotes(data.parseNotes);

      if (effectiveCustomer) {
        if (nextCustomer) {
          patchAdminNewQuote({ customer: nextCustomer });
        }
        const priceRes = await fetch(
          `/api/products/catalog?customerId=${encodeURIComponent(effectiveCustomer.id)}`,
        );
        const priceData = (await priceRes.json().catch(() => ({}))) as {
          unitPrices?: Record<string, number>;
          error?: string;
        };
        if (!priceRes.ok) {
          setError(
            priceData.error ??
              "Ítems detectados, pero no se pudieron cargar precios del cliente",
          );
          return;
        }
        const unitPrices = priceData.unitPrices ?? {};
        for (const line of aiLines) {
          const unitPrice = unitPrices[line.code];
          if (unitPrice == null || !Number.isFinite(unitPrice)) continue;
          addOrUpdate({ ...line, unitPrice });
        }
        patchAdminNewQuote({
          preloadToken: token,
          preloadNotes: data.notes,
          preloadDeliveryDate: data.deliveryDate,
          suggestedProductIds: aiLines.map((l) => l.productId),
          aiHint: data.parseNotes,
          pendingAiLines: [],
          pendingCustomerNameHint: null,
        });
      } else if (aiLines.length > 0) {
        // Emphasize existing CustomerPicker — no second modal.
        patchAdminNewQuote({
          preloadToken: token,
          preloadNotes: data.notes,
          preloadDeliveryDate: data.deliveryDate,
          suggestedProductIds: aiLines.map((l) => l.productId),
          aiHint: data.parseNotes,
          pendingAiLines: aiLines,
          pendingCustomerNameHint: data.suggestedCustomerName,
          focusSearchToken: draft.focusSearchToken + 1,
          customerAttentionToken: draft.customerAttentionToken + 1,
        });
      } else if ((data.unmatched?.length ?? 0) === 0) {
        setError(
          "No se detectaron ítems. Revisá el mensaje o cargá el pedido a mano.",
        );
      }
    } catch {
      setError("Error de red al interpretar el mensaje");
    } finally {
      setLoading(false);
    }
  }

  // Rochi handoff: inject pasted order into this same panel, then interpret.
  useEffect(() => {
    if (!enabled) return;
    if (!quoteFromTextPrefillToken) return;
    if (quoteFromTextPrefillToken === lastPrefillTokenRef.current) return;
    const incoming = quoteFromTextPrefill?.trim() ?? "";
    if (!incoming) return;

    lastPrefillTokenRef.current = quoteFromTextPrefillToken;
    setText(incoming);
    patchAdminNewQuote({ quoteFromTextPrefill: null });
    void interpret(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- token-driven handoff only
  }, [enabled, quoteFromTextPrefillToken, quoteFromTextPrefill]);

  if (!enabled) return null;

  return (
    <div
      data-rochi-target="quote-from-text"
      className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50/80 p-4"
    >
      <div className="mb-2 flex items-center gap-2">
        <Sparkles
          className="h-4 w-4 text-[var(--brand-primary)]"
          aria-hidden
        />
        <Label htmlFor="quote-from-text" className="mb-0">
          Pegar mensaje del cliente
        </Label>
      </div>
      <p className="mb-2 text-xs text-neutral-500">
        Email o WhatsApp. Se precarga el formulario para que lo revises — no
        guarda ni envía solo.
      </p>
      <textarea
        id="quote-from-text"
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={loading}
        placeholder={
          "Ej: Hola, necesito 5 kg de jamón crudo y 2 de queso tybo para mañana. Gracias."
        }
        className={cn(
          "flex w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm placeholder:text-neutral-400 disabled:cursor-not-allowed disabled:opacity-50",
          FOCUS_BRAND_BORDER,
        )}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void interpret()}
          disabled={loading || !text.trim()}
        >
          {loading ? (
            <>
              <Spinner className="mr-2" />
              Interpretando…
            </>
          ) : (
            "Interpretar y precargar"
          )}
        </Button>
        {text.trim() ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              setText("");
              setError(null);
              setUnmatched([]);
              setParseNotes(null);
            }}
          >
            Limpiar texto
          </Button>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {awaitingCustomer ? (
        <p
          className="mt-2 text-sm font-medium text-[var(--brand-primary)]"
          role="status"
        >
          Ítems listos. Elegí o creá un cliente abajo para aplicar precios de
          lista (no se usan precios base).
        </p>
      ) : null}
      {parseNotes ? (
        <p className="mt-2 text-sm text-amber-800" role="status">
          {parseNotes}
        </p>
      ) : null}
      {unmatched.length > 0 ? (
        <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <p className="font-medium">Sin match en catálogo (revisá a mano):</p>
          <ul className="mt-1 list-inside list-disc">
            {unmatched.map((u, i) => (
              <li key={`${u.productQuery}-${i}`}>
                {u.productQuery}
                {u.qty != null ? ` · cant. ${u.qty}` : ""}
                {u.reason ? ` — ${u.reason}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
