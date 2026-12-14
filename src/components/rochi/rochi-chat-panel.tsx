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
import {
  asQuoteDraftProposal,
  RochiQuoteDraftConfirm,
  useRochiNavigateAction,
} from "@/components/rochi/rochi-tool-parts";
import {
  ROCHI_ATTACHMENT_MAX_BYTES,
  ROCHI_ATTACHMENT_MAX_COUNT,
  ROCHI_IMAGE_MEDIA_TYPES,
  validateRochiAttachmentParts,
} from "@/lib/rochi/attachments";
import { ROCHI_MAX_CHARS } from "@/lib/rochi/constants";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import { cn } from "@/lib/utils";

type RochiChatPanelProps = {
  open: boolean;
  onClose: () => void;
};

export function RochiChatPanel({ open, onClose }: RochiChatPanelProps) {
  const [input, setInput] = useState("");
  const [pendingFiles, setPendingFiles] = useState<FileList | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const navigate = useRochiNavigateAction();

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
          const section =
            typeof toolCall.input === "object" &&
            toolCall.input &&
            "section" in toolCall.input
              ? String((toolCall.input as { section: string }).section)
              : "";
          const result = navigate(section);
          addToolOutput({
            tool: "navigateAdmin",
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
    if ((!trimmed && !hasFiles) || status !== "ready") return;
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
      <header className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2 dark:border-neutral-700">
        <RochiAvatar state={avatarState} size={32} />
        <div className="min-w-0 flex-1">
          <h2
            id="rochi-chat-title"
            className="text-sm font-semibold text-neutral-900 dark:text-neutral-50"
          >
            Rochi
          </h2>
          <p className="text-[11px] text-neutral-500">Asistente del admin</p>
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
        className="flex-1 space-y-3 overflow-y-auto px-3 py-3 text-sm"
      >
        {messages.length === 0 ? (
          <p className="text-neutral-500">
            Hola — puedo llevarte a una sección, buscar clientes/productos,
            armar un borrador desde un mensaje o foto del pedido, o responder
            consultas de solo lectura.
          </p>
        ) : null}

        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "rounded-lg px-2.5 py-2",
              message.role === "user"
                ? "ml-6 bg-[color-mix(in_srgb,#b74723_12%,transparent)]"
                : "mr-4 bg-neutral-100 dark:bg-neutral-800/80",
            )}
          >
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-neutral-500">
              {message.role === "user" ? "Vos" : "Rochi"}
            </p>
            {message.parts.map((part, index) => {
              if (part.type === "text") {
                return (
                  <p
                    key={`${message.id}-t-${index}`}
                    className="whitespace-pre-wrap text-neutral-800 dark:text-neutral-100"
                  >
                    {part.text}
                  </p>
                );
              }

              if (isFileUIPart(part) && part.mediaType.startsWith("image/")) {
                return (
                  // eslint-disable-next-line @next/next/no-img-element -- ephemeral data URL preview
                  <img
                    key={`${message.id}-f-${index}`}
                    src={part.url}
                    alt={part.filename || "Adjunto"}
                    className="mt-1 max-h-36 max-w-full rounded border border-neutral-200 object-contain dark:border-neutral-600"
                  />
                );
              }

              if (part.type === "tool-prepareQuoteDraft") {
                if (part.state === "output-available") {
                  const out = part.output as { error?: string };
                  if (out?.error) {
                    return (
                      <p
                        key={part.toolCallId}
                        className="text-xs text-red-600"
                      >
                        {out.error}
                      </p>
                    );
                  }
                  const draft = asQuoteDraftProposal(part.output);
                  if (!draft) {
                    return (
                      <p
                        key={part.toolCallId}
                        className="text-xs text-neutral-500"
                      >
                        No se pudo armar el borrador.
                      </p>
                    );
                  }
                  return (
                    <RochiQuoteDraftConfirm
                      key={part.toolCallId}
                      draft={draft}
                    />
                  );
                }
                return (
                  <p
                    key={part.toolCallId}
                    className="text-xs text-neutral-500"
                  >
                    Preparando borrador…
                  </p>
                );
              }

              if (part.type.startsWith("tool-")) {
                const label = part.type.replace(/^tool-/, "");
                if (
                  "state" in part &&
                  (part.state === "input-streaming" ||
                    part.state === "input-available")
                ) {
                  return (
                    <p
                      key={part.toolCallId}
                      className="text-xs text-neutral-500"
                    >
                      {label}…
                    </p>
                  );
                }
                if ("state" in part && part.state === "output-available") {
                  return (
                    <details
                      key={part.toolCallId}
                      className="mt-1 text-xs text-neutral-500"
                    >
                      <summary>{label}</summary>
                      <pre className="mt-1 max-h-28 overflow-auto whitespace-pre-wrap break-words">
                        {JSON.stringify(part.output, null, 2)}
                      </pre>
                    </details>
                  );
                }
              }

              return null;
            })}
          </div>
        ))}

        {status === "submitted" ? (
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Spinner className="h-3.5 w-3.5" />
            Pensando…
          </div>
        ) : null}
        {error ? (
          <p className="text-xs text-red-600">
            Algo falló. Probá de nuevo en un momento.
          </p>
        ) : null}
      </div>

      <form
        className="border-t border-neutral-200 p-2 dark:border-neutral-700"
        onSubmit={handleSubmit}
      >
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
            disabled={status !== "ready"}
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={status !== "ready"}
            placeholder="Mensaje o foto del pedido…"
            className={cn(
              "h-9 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-2.5 text-sm dark:border-neutral-600 dark:bg-neutral-900",
              FOCUS_BRAND_BORDER,
            )}
            maxLength={ROCHI_MAX_CHARS}
          />
          <Button
            type="submit"
            size="sm"
            disabled={
              status !== "ready" ||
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
