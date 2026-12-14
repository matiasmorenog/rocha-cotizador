"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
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
  ROCHI_ATTACHMENT_MAX_FILES,
  rochiAttachmentAcceptAttr,
} from "@/lib/rochi/attachments";
import { ROCHI_MAX_CHARS } from "@/lib/rochi/constants";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import { cn } from "@/lib/utils";

type RochiChatPanelProps = {
  open: boolean;
  onClose: () => void;
};

type PendingFile = {
  id: string;
  file: File;
  previewUrl: string | null;
};

async function filesToDataUrlParts(
  files: File[],
): Promise<
  Array<{ type: "file"; filename: string; mediaType: string; url: string }>
> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<{
          type: "file";
          filename: string;
          mediaType: string;
          url: string;
        }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve({
              type: "file",
              filename: file.name,
              mediaType: file.type || "application/octet-stream",
              url: reader.result as string,
            });
          };
          reader.onerror = () => reject(reader.error ?? new Error("read failed"));
          reader.readAsDataURL(file);
        }),
    ),
  );
}

export function RochiChatPanel({ open, onClose }: RochiChatPanelProps) {
  const [input, setInput] = useState("");
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  useEffect(() => {
    return () => {
      for (const p of pendingFiles) {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, [pendingFiles]);

  const avatarState: RochiAvatarState =
    status === "submitted"
      ? "thinking"
      : status === "streaming"
        ? "talking"
        : "idle";

  function clearPendingFiles() {
    setPendingFiles((prev) => {
      for (const p of prev) {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      }
      return [];
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function onPickFiles(list: FileList | null) {
    setAttachError(null);
    if (!list || list.length === 0) return;
    const incoming = Array.from(list);
    setPendingFiles((prev) => {
      const room = ROCHI_ATTACHMENT_MAX_FILES - prev.length;
      if (room <= 0) {
        setAttachError(`Máximo ${ROCHI_ATTACHMENT_MAX_FILES} adjuntos`);
        return prev;
      }
      const next = [...prev];
      for (const file of incoming.slice(0, room)) {
        if (file.size > ROCHI_ATTACHMENT_MAX_BYTES) {
          setAttachError(
            `Cada archivo debe pesar menos de ${Math.round(ROCHI_ATTACHMENT_MAX_BYTES / (1024 * 1024))} MB`,
          );
          continue;
        }
        const accept = rochiAttachmentAcceptAttr().split(",");
        if (!accept.includes(file.type)) {
          setAttachError("Solo JPEG, PNG, WebP o PDF");
          continue;
        }
        next.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
          file,
          previewUrl: file.type.startsWith("image/")
            ? URL.createObjectURL(file)
            : null,
        });
      }
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submitChat() {
    const trimmed = input.trim();
    if (status !== "ready") return;
    if (!trimmed && pendingFiles.length === 0) return;
    if (trimmed.length > ROCHI_MAX_CHARS) return;

    setAttachError(null);
    const files = pendingFiles.map((p) => p.file);
    const fileParts =
      files.length > 0 ? await filesToDataUrlParts(files) : [];

    const text =
      trimmed ||
      (fileParts.length > 0
        ? "Interpretá el pedido del adjunto y prepará un borrador de cotización."
        : "");

    sendMessage({
      role: "user",
      parts: [{ type: "text", text }, ...fileParts],
    });
    setInput("");
    clearPendingFiles();
  }

  if (!open) return null;

  const canSend =
    status === "ready" &&
    (Boolean(input.trim()) || pendingFiles.length > 0) &&
    input.trim().length <= ROCHI_MAX_CHARS;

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
            armar un borrador desde un mensaje o una foto/PDF del pedido, o
            responder consultas de solo lectura.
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

              if (part.type === "file") {
                if (part.mediaType?.startsWith("image/")) {
                  return (
                    // eslint-disable-next-line @next/next/no-img-element -- chat data URL preview
                    <img
                      key={`${message.id}-f-${index}`}
                      src={part.url}
                      alt={part.filename ?? "Adjunto"}
                      className="mt-1 max-h-36 max-w-full rounded border border-neutral-200 object-contain dark:border-neutral-600"
                    />
                  );
                }
                return (
                  <p
                    key={`${message.id}-f-${index}`}
                    className="mt-1 text-xs text-neutral-600 dark:text-neutral-300"
                  >
                    PDF: {part.filename ?? "documento.pdf"}
                  </p>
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
        onSubmit={(e) => {
          e.preventDefault();
          void submitChat();
        }}
      >
        {pendingFiles.length > 0 ? (
          <ul className="mb-2 flex flex-wrap gap-2">
            {pendingFiles.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-1.5 rounded border border-neutral-200 bg-neutral-50 px-1.5 py-1 text-[11px] dark:border-neutral-600 dark:bg-neutral-900"
              >
                {p.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.previewUrl}
                    alt=""
                    className="h-8 w-8 rounded object-cover"
                  />
                ) : (
                  <span className="px-1">PDF</span>
                )}
                <span className="max-w-[7rem] truncate">{p.file.name}</span>
                <button
                  type="button"
                  className="rounded p-0.5 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                  aria-label={`Quitar ${p.file.name}`}
                  onClick={() => {
                    setPendingFiles((prev) => {
                      const target = prev.find((x) => x.id === p.id);
                      if (target?.previewUrl) {
                        URL.revokeObjectURL(target.previewUrl);
                      }
                      return prev.filter((x) => x.id !== p.id);
                    });
                  }}
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {attachError ? (
          <p className="mb-1 text-[11px] text-red-600">{attachError}</p>
        ) : null}
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={rochiAttachmentAcceptAttr()}
            multiple
            className="sr-only"
            onChange={(e) => onPickFiles(e.target.files)}
          />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="shrink-0"
            disabled={status !== "ready"}
            aria-label="Adjuntar foto o PDF"
            title="Adjuntar foto o PDF del pedido"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={status !== "ready"}
            placeholder="Escribile a Rochi… o adjuntá pedido"
            className={cn(
              "h-9 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-2.5 text-sm dark:border-neutral-600 dark:bg-neutral-900",
              FOCUS_BRAND_BORDER,
            )}
            maxLength={ROCHI_MAX_CHARS}
          />
          <Button type="submit" size="sm" disabled={!canSend}>
            Enviar
          </Button>
        </div>
      </form>
    </div>
  );
}
