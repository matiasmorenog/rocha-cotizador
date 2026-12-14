"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { RochiAvatar, type RochiAvatarState } from "@/components/rochi/rochi-avatar";
import { RochiUserAvatar } from "@/components/rochi/rochi-user-avatar";
import {
  asQuoteDraftProposal,
  RochiQuoteDraftConfirm,
  useRochiNavigateAction,
  useRochiOpenQuoteFromText,
} from "@/components/rochi/rochi-tool-parts";
import { ROCHI_MAX_CHARS } from "@/lib/rochi/constants";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import { playUiSoftSound } from "@/lib/ui-soft-sound";
import { cn } from "@/lib/utils";

type RochiChatPanelProps = {
  open: boolean;
  onClose: () => void;
  quoteFromTextEnabled?: boolean;
};

export function RochiChatPanel({
  open,
  onClose,
  quoteFromTextEnabled = false,
}: RochiChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const navigate = useRochiNavigateAction();
  const openQuoteFromText = useRochiOpenQuoteFromText();

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/admin/rochi/chat",
      }),
    [],
  );

  const { messages, sendMessage, status, error, addToolOutput, stop } =
    useChat({
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
      async onToolCall({ toolCall }) {
        if (toolCall.dynamic) return;
        if (toolCall.toolName === "navigateAdmin") {
          const inputObj =
            typeof toolCall.input === "object" && toolCall.input
              ? (toolCall.input as { section?: string; target?: string })
              : {};
          const section = String(inputObj.section ?? "");
          const target =
            typeof inputObj.target === "string" ? inputObj.target : undefined;
          const result = navigate(section, target);
          addToolOutput({
            tool: "navigateAdmin",
            toolCallId: toolCall.toolCallId,
            output: result,
          });
          return;
        }
        if (toolCall.toolName === "openQuoteFromText") {
          const inputObj =
            typeof toolCall.input === "object" && toolCall.input
              ? (toolCall.input as { text?: string })
              : {};
          const result = openQuoteFromText(String(inputObj.text ?? ""), {
            enabled: quoteFromTextEnabled,
          });
          addToolOutput({
            tool: "openQuoteFromText",
            toolCallId: toolCall.toolCallId,
            output: result,
          });
        }
      },
    });

  useEffect(() => {
    if (!open) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, open, status]);

  // Soft micro tick when assistant finishes streaming a reply (receive).
  const prevStatusRef = useRef(status);
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;
    if (!open) return;
    if (prev === "streaming" && status === "ready") {
      playUiSoftSound("micro", "close");
    }
  }, [status, open]);

  // Close on outside click (not FAB) and Escape — same as X button (stop stream).
  useEffect(() => {
    if (!open) return;

    const close = () => {
      stop();
      onClose();
    };

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".rochi-chat-panel")) return;
      if (target.closest(".rochi-fab")) return;
      close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, stop]);

  const avatarState: RochiAvatarState =
    status === "submitted"
      ? "thinking"
      : status === "streaming"
        ? "talking"
        : "idle";

  if (!open) return null;

  return (
    <div
      className="rochi-chat-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="rochi-chat-title"
    >
      <header className="rochi-chat-header flex items-center gap-2 border-b px-3 py-2">
        <RochiAvatar state={avatarState} size={48} />
        <div className="min-w-0 flex-1">
          <h2 id="rochi-chat-title" className="rochi-chat-title text-sm font-semibold">
            Rochi
          </h2>
          <p className="rochi-chat-subtitle text-[11px]">Asistente del admin</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Cerrar Rochi"
          onClick={() => {
            stop();
            onClose();
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      </header>

      <div
        ref={scrollerRef}
        className="rochi-chat-scroller flex-1 space-y-2.5 overflow-y-auto px-3 py-3 text-sm"
      >
        {messages.length === 0 ? (
          <div className="rochi-chat-row rochi-chat-row--assistant">
            <RochiAvatar state="idle" size={40} />
            <div className="rochi-chat-bubble rochi-chat-bubble--assistant">
              <p>
                Hola — puedo llevarte a una sección, buscar clientes/productos,
                armar un borrador de cotización desde un mensaje, o responder
                consultas de solo lectura.
              </p>
            </div>
          </div>
        ) : null}

        {messages.map((message) => {
          const isUser = message.role === "user";
          const visibleNodes = message.parts.flatMap((part, index) => {
            if (part.type === "text") {
              const text = part.text.trim();
              if (!text) return [];
              return [
                <p
                  key={`${message.id}-t-${index}`}
                  className="whitespace-pre-wrap"
                >
                  {part.text}
                </p>,
              ];
            }

            // Only user-facing tool UI: quote draft confirm. All other tools
            // (navigateAdmin, lookups, …) stay internal — never dump JSON.
            if (part.type === "tool-prepareQuoteDraft") {
              if (part.state === "output-available") {
                const out = part.output as { error?: string };
                if (out?.error) {
                  return [
                    <p
                      key={part.toolCallId}
                      className="text-xs text-red-600"
                    >
                      {out.error}
                    </p>,
                  ];
                }
                const draft = asQuoteDraftProposal(part.output);
                if (!draft) {
                  return [
                    <p
                      key={part.toolCallId}
                      className="rochi-chat-muted text-xs"
                    >
                      No se pudo armar el borrador.
                    </p>,
                  ];
                }
                return [
                  <RochiQuoteDraftConfirm
                    key={part.toolCallId}
                    draft={draft}
                  />,
                ];
              }
              return [
                <p
                  key={part.toolCallId}
                  className="rochi-chat-muted text-xs"
                >
                  Preparando borrador…
                </p>,
              ];
            }

            return [];
          });

          // Tool-only assistant turns: no empty bubble / avatar row.
          if (visibleNodes.length === 0) return null;

          return (
            <div
              key={message.id}
              className={cn(
                "rochi-chat-row",
                isUser ? "rochi-chat-row--user" : "rochi-chat-row--assistant",
              )}
            >
              {!isUser ? <RochiAvatar state="idle" size={40} /> : null}
              <div
                className={cn(
                  "rochi-chat-bubble",
                  isUser
                    ? "rochi-chat-bubble--user"
                    : "rochi-chat-bubble--assistant",
                )}
              >
                {visibleNodes}
              </div>
              {isUser ? <RochiUserAvatar size={40} /> : null}
            </div>
          );
        })}

        {status === "submitted" ? (
          <div className="rochi-chat-row rochi-chat-row--assistant">
            <RochiAvatar state="thinking" size={40} />
            <div className="rochi-chat-bubble rochi-chat-bubble--assistant rochi-chat-muted flex items-center gap-2 text-xs">
              <Spinner className="h-3.5 w-3.5" />
              Pensando…
            </div>
          </div>
        ) : null}
        {error ? (
          <p className="text-xs text-red-600">
            Algo falló. Probá de nuevo en un momento.
          </p>
        ) : null}
      </div>

      <form
        className="rochi-chat-composer border-t p-2"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = input.trim();
          if (!trimmed || status !== "ready") return;
          if (trimmed.length > ROCHI_MAX_CHARS) return;
          playUiSoftSound("micro", "open");
          sendMessage({ text: trimmed });
          setInput("");
        }}
      >
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={status !== "ready"}
            placeholder="Escribile a Rochi…"
            className={cn(
              "rochi-chat-input h-9 min-w-0 flex-1 rounded-md border px-2.5 text-sm",
              FOCUS_BRAND_BORDER,
            )}
            maxLength={ROCHI_MAX_CHARS}
          />
          <Button
            type="submit"
            size="sm"
            disabled={status !== "ready" || !input.trim()}
          >
            Enviar
          </Button>
        </div>
      </form>
    </div>
  );
}
