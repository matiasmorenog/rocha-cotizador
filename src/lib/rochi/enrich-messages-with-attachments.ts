/**
 * Server-side: OCR file parts on the last user message, inject transcript text,
 * and strip heavy data URLs before the chat model (tokens + cost).
 */

import type { UIMessage } from "ai";
import { isFileUIPart, isTextUIPart } from "ai";
import { validateRochiAttachments } from "@/lib/rochi/attachments";
import {
  extractOrderTextFromAttachments,
  mergeAttachmentTranscript,
} from "@/lib/rochi/extract-attachment-text";

export type EnrichAttachmentsResult =
  | { ok: true; messages: UIMessage[] }
  | { ok: false; status: number; error: string };

function collectFileParts(message: UIMessage) {
  return (message.parts ?? []).filter(isFileUIPart);
}

function collectText(message: UIMessage): string {
  return (message.parts ?? [])
    .filter(isTextUIPart)
    .map((p) => p.text)
    .join("");
}

/**
 * If the latest user turn has attachments, OCR them and rewrite that message
 * to text-only (OCR block + optional admin note). Earlier turns unchanged.
 */
export async function enrichMessagesWithAttachments(
  messages: UIMessage[],
): Promise<EnrichAttachmentsResult> {
  if (messages.length === 0) {
    return { ok: true, messages };
  }

  const lastIdx = [...messages]
    .map((m, i) => ({ m, i }))
    .reverse()
    .find((x) => x.m.role === "user")?.i;

  if (lastIdx == null) {
    return { ok: true, messages };
  }

  const last = messages[lastIdx]!;
  const fileParts = collectFileParts(last);
  if (fileParts.length === 0) {
    return { ok: true, messages };
  }

  const validated = validateRochiAttachments(
    fileParts.map((p) => ({
      mediaType: p.mediaType,
      filename: p.filename,
      url: p.url,
    })),
  );
  if (!validated.ok) {
    return { ok: false, status: 400, error: validated.error.message };
  }

  let transcript: string;
  try {
    const extracted = await extractOrderTextFromAttachments(validated.files);
    transcript = extracted.transcript;
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "No se pudo leer el adjunto con visión/OCR";
    return { ok: false, status: 422, error: message };
  }

  const userText = collectText(last);
  const merged = mergeAttachmentTranscript({
    userText,
    transcript,
    filenames: validated.files.map((f) => f.filename),
  });

  const next: UIMessage = {
    ...last,
    parts: [{ type: "text", text: merged }],
  };

  const out = messages.slice();
  out[lastIdx] = next;
  return { ok: true, messages: out };
}
