/**
 * Vision / multimodal OCR of order photos or PDFs via AI Gateway.
 * Returns plain text for the existing quote-from-text / prepareQuoteDraft pipeline.
 */

import { generateText, gateway } from "ai";
import { rochiVisionModelId } from "@/lib/rochi/flag";
import type { ValidatedRochiAttachment } from "@/lib/rochi/attachments";

const OCR_SYSTEM = `Sos un asistente de Rocha Cotizador (mayorista Argentina).
Tu única tarea: transcribir el contenido de un pedido en una foto o PDF.

Reglas estrictas:
- Solo texto que se vea en el adjunto. Nunca inventes productos, códigos, cantidades, fechas ni clientes.
- Si algo no se lee, omitilo o marcá "[ilegible]".
- Conservá códigos, cantidades, unidades (kg / unidades), nombres de comercio y fechas tal como aparecen.
- Salida: texto plano en español, una línea por ítem cuando sea posible. Sin markdown ni comentarios.`;

export async function extractOrderTextFromAttachment(
  file: ValidatedRochiAttachment,
): Promise<string> {
  const { text } = await generateText({
    model: gateway(rochiVisionModelId()),
    system: OCR_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Transcribí el pedido del adjunto "${file.filename}" (${file.mediaType}). Solo lo visible; no inventes.`,
          },
          {
            type: "file",
            mediaType: file.mediaType,
            filename: file.filename,
            data: file.base64,
          },
        ],
      },
    ],
  });

  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(
      `No se pudo leer texto del adjunto ${file.filename}. Probá otra foto o PDF más nítido.`,
    );
  }
  return trimmed;
}

export async function extractOrderTextFromAttachments(
  files: ValidatedRochiAttachment[],
): Promise<{ transcript: string; perFile: Array<{ filename: string; text: string }> }> {
  const perFile: Array<{ filename: string; text: string }> = [];
  for (const file of files) {
    const text = await extractOrderTextFromAttachment(file);
    perFile.push({ filename: file.filename, text });
  }
  const transcript = perFile
    .map((p) =>
      files.length > 1
        ? `--- ${p.filename} ---\n${p.text}`
        : p.text,
    )
    .join("\n\n");
  return { transcript, perFile };
}

/**
 * Merge OCR transcript into user message text for prepareQuoteDraft.
 */
export function mergeAttachmentTranscript(opts: {
  userText: string;
  transcript: string;
  filenames: string[];
}): string {
  const label =
    opts.filenames.length === 1
      ? `Adjunto (${opts.filenames[0]})`
      : `Adjuntos (${opts.filenames.join(", ")})`;
  const block = `[${label} — texto OCR/visión; puede errar]\n${opts.transcript.trim()}`;
  const user = opts.userText.trim();
  if (!user) return block;
  return `${block}\n\nMensaje del admin:\n${user}`;
}
