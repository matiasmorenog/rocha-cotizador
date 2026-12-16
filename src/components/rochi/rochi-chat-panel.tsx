"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  convertFileListToFileUIParts,
  isFileUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { RochiAvatar, type RochiAvatarState } from "@/components/rochi/rochi-avatar";
import { RochiUserAvatar } from "@/components/rochi/rochi-user-avatar";
import {
  asQuoteDraftProposal,
  RochiQuoteDraftConfirm,
  useRochiCustomerNavigateAction,
  useRochiNavigateAction,
  type RochiVariant,
  useRochiOpenQuoteFromText,
} from "@/components/rochi/rochi-tool-parts";
import {
  ROCHI_ATTACHMENT_MAX_BYTES,
  ROCHI_ATTACHMENT_MAX_COUNT,
  ROCHI_IMAGE_MEDIA_TYPES,
  ROCHI_CUSTOMER_WELCOME_LINES,
  ROCHI_MAX_CHARS,
  ROCHI_WELCOME_LINES,
} from "@/lib/rochi/constants";
import { validateRochiAttachmentParts } from "@/lib/rochi/attachments";
import { splitRochiBold } from "@/lib/rochi/inline-bold";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import { playUiSoftSound } from "@/lib/ui-soft-sound";
import { cn } from "@/lib/utils";
import type { CustomerModuleSession } from "@/types/auth";

const NO_MODULES: readonly CustomerModuleSession[] = [];

type RochiChatPanelProps = {
  open: boolean;
  onClose: () => void;
  quoteFromTextEnabled?: boolean;
  /** "customer" talks to the session-scoped customer API and customer routes only. */
  variant?: RochiVariant;
  customerModules?: readonly CustomerModuleSession[];
};

export function RochiChatPanel({
  open,
  onClose,
  quoteFromTextEnabled = false,
  variant = "admin",
  customerModules = NO_MODULES,
}: RochiChatPanelProps) {
  const isCustomer = variant === "customer";
  const [input, setInput] = useState("");
  const [pendingFiles, setPendingFiles] = useState<FileList | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const navigate = useRochiNavigateAction();
  const openQuoteFromText = useRochiOpenQuoteFromText();
  const navigateCustomer = useRochiCustomerNavigateAction(customerModules);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: isCustomer ? "/api/customer/rochi/chat" : "/api/admin/rochi/chat",
      }),
    [isCustomer],
  );

  const { messages, sendMessage, status, error, addToolOutput, stop } =
    useChat({
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
      async onToolCall({ toolCall }) {
        if (toolCall.dynamic) return;
        if (isCustomer) {
          // Customer API only exposes navigateCustomer as a client tool.
          if (toolCall.toolName !== "navigateCustomer") return;
          const inputObj =
            typeof toolCall.input === "object" && toolCall.input
              ? (toolCall.input as { section?: string })
              : {};
          addToolOutput({
            tool: "navigateCustomer",
            toolCallId: toolCall.toolCallId,
            output: navigateCustomer(String(inputObj.section ?? "")),
          });
          return;
        }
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

  // "error" must stay sendable: useChat clears the error on the next send.
  const canSend = status === "ready" || status === "error";

  const avatarState: RochiAvatarState =
    status === "submitted"
      ? "thinking"
      : status === "streaming"
        ? "talking"
        : "idle";

  const pendingNames = useMemo(() => {
    if (!pendingFiles || pendingFiles.length === 0) return [];
    return Array.from(pendingFiles).map((f) => f.name);
  }, [pendingFiles]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    const hasFiles = Boolean(pendingFiles && pendingFiles.length > 0);
    if ((!trimmed && !hasFiles) || !canSend) return;
    if (trimmed.length > ROCHI_MAX_CHARS) return;

    setAttachError(null);

    let files: Awaited<ReturnType<typeof convertFileListToFileUIParts>> | undefined;
    if (hasFiles && pendingFiles) {
      if (pendingFiles.length > ROCHI_ATTACHMENT_MAX_COUNT) {
        setAttachError(
          `Máximo ${ROCHI_ATTACHMENT_MAX_COUNT} archivos por mensaje`,
        );
        return;
      }
      for (const file of Array.from(pendingFiles)) {
        if (file.size > ROCHI_ATTACHMENT_MAX_BYTES) {
          setAttachError(
            `La imagen supera el máximo de ${Math.floor(ROCHI_ATTACHMENT_MAX_BYTES / (1024 * 1024))} MB`,
          );
          return;
        }
        if (
          !(ROCHI_IMAGE_MEDIA_TYPES as readonly string[]).includes(file.type)
        ) {
          if (file.type === "application/pdf") {
            setAttachError(
              "PDF todavía no está soportado. Por ahora pegá una foto (JPEG/PNG/WebP).",
            );
          } else {
            setAttachError("Usá JPEG, PNG o WebP.");
          }
          return;
        }
      }
      files = await convertFileListToFileUIParts(pendingFiles);
      const check = validateRochiAttachmentParts(files);
      if (!check.ok) {
        setAttachError(check.error);
        return;
      }
    }

    const text =
      trimmed ||
      (hasFiles
        ? "Te adjunto foto(s) del pedido. Transcribí lo visible y armá un borrador de cotización."
        : "");

    playUiSoftSound("micro", "open");
    await sendMessage(
      files && files.length > 0 ? { text, files } : { text },
    );
    setInput("");
    setPendingFiles(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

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
          <p className="rochi-chat-subtitle text-xs">
            {isCustomer ? "Tu asistente" : "Asistente del admin"}
          </p>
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
            <div className="rochi-chat-bubble rochi-chat-bubble--assistant space-y-2">
              {(isCustomer
                ? ROCHI_CUSTOMER_WELCOME_LINES
                : ROCHI_WELCOME_LINES
              ).map((line) => (
                <p key={line}>{line}</p>
              ))}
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
                  {isUser
                    ? part.text
                    : splitRochiBold(part.text).map((seg, i) =>
                        seg.bold ? (
                          <strong key={i} className="font-semibold">
                            {seg.text}
                          </strong>
                        ) : (
                          seg.text
                        ),
                      )}
                </p>,
              ];
            }

            if (isFileUIPart(part) && part.mediaType.startsWith("image/")) {
              return [
                // eslint-disable-next-line @next/next/no-img-element -- ephemeral data URL preview
                <img
                  key={`${message.id}-f-${index}`}
                  src={part.url}
                  alt={part.filename || "Adjunto"}
                  className="mt-1 max-h-36 max-w-full rounded border border-neutral-200 object-contain dark:border-neutral-600"
                />,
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
                    variant={variant}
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
            {rochiErrorMessage(error)}
          </p>
        ) : null}
      </div>

      <form className="rochi-chat-composer border-t p-2" onSubmit={handleSubmit}>
        {pendingNames.length > 0 ? (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300">
            {pendingNames.map((name) => (
              <span
                key={name}
                className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-neutral-800"
              >
                {name}
              </span>
            ))}
            <button
              type="button"
              className="text-neutral-500 underline"
              onClick={() => {
                setPendingFiles(null);
                setAttachError(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            >
              Quitar
            </button>
          </div>
        ) : null}
        {attachError ? (
          <p className="mb-1.5 text-xs text-red-600">{attachError}</p>
        ) : null}
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={ROCHI_IMAGE_MEDIA_TYPES.join(",")}
            multiple
            className="hidden"
            onChange={(e) => {
              setAttachError(null);
              setPendingFiles(e.target.files);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Adjuntar foto del pedido"
            disabled={!canSend}
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!canSend}
            placeholder="Mensaje o foto del pedido…"
            className={cn(
              "rochi-chat-input h-9 min-w-0 flex-1 rounded-md border px-2.5 text-sm",
              FOCUS_BRAND_BORDER,
            )}
            maxLength={ROCHI_MAX_CHARS}
          />
          <Button
            type="submit"
            size="sm"
            disabled={
              !canSend ||
              (!input.trim() && pendingNames.length === 0)
            }
          >
            Enviar
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Surface the API's `{ error }` body (e.g. rate limit) instead of a generic line. */
function rochiErrorMessage(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: unknown };
    if (typeof parsed.error === "string" && parsed.error.trim()) {
      return parsed.error;
    }
  } catch {
    // Not a JSON body — fall through to the generic copy.
  }
  return "Algo falló. Probá de nuevo en un momento.";
}
