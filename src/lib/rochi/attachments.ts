/**
 * Rochi chat attachment gates (photos first; PDF later).
 * Request-scoped only — no Blob / DB persistence.
 */

export const ROCHI_ATTACHMENT_MAX_BYTES = 3 * 1024 * 1024; // 3 MB
export const ROCHI_ATTACHMENT_MAX_COUNT = 3;

/** Photos supported in v1 (vision via AI Gateway). */
export const ROCHI_IMAGE_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type RochiImageMediaType = (typeof ROCHI_IMAGE_MEDIA_TYPES)[number];

export function isRochiImageMediaType(mediaType: string): boolean {
  const normalized = mediaType.trim().toLowerCase().split(";")[0]?.trim() ?? "";
  return (ROCHI_IMAGE_MEDIA_TYPES as readonly string[]).includes(normalized);
}

/** Approx decoded byte length of a data: URL payload. */
export function estimateDataUrlBytes(url: string): number | null {
  const trimmed = url.trim();
  if (!trimmed.startsWith("data:")) return null;
  const comma = trimmed.indexOf(",");
  if (comma < 0) return null;
  const meta = trimmed.slice(5, comma);
  const payload = trimmed.slice(comma + 1);
  if (meta.includes(";base64")) {
    const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  try {
    return decodeURIComponent(payload).length;
  } catch {
    return payload.length;
  }
}

export type RochiAttachmentPart = {
  type: "file";
  mediaType: string;
  url: string;
  filename?: string;
};

export type RochiAttachmentValidation =
  | { ok: true; images: RochiAttachmentPart[] }
  | { ok: false; error: string };

/**
 * Validate file parts on the last user message.
 * Rejects PDF and other non-image types in v1 with a clear message.
 */
export function validateRochiAttachmentParts(
  parts: ReadonlyArray<{ type: string; mediaType?: string; url?: string; filename?: string }>,
): RochiAttachmentValidation {
  const files = parts.filter((p) => p.type === "file") as RochiAttachmentPart[];
  if (files.length === 0) {
    return { ok: true, images: [] };
  }
  if (files.length > ROCHI_ATTACHMENT_MAX_COUNT) {
    return {
      ok: false,
      error: `Máximo ${ROCHI_ATTACHMENT_MAX_COUNT} archivos por mensaje`,
    };
  }

  const images: RochiAttachmentPart[] = [];
  for (const file of files) {
    const mediaType = (file.mediaType ?? "").trim().toLowerCase().split(";")[0]?.trim() ?? "";
    if (mediaType === "application/pdf") {
      return {
        ok: false,
        error:
          "PDF todavía no está soportado. Por ahora pegá una foto (JPEG/PNG/WebP) del pedido.",
      };
    }
    if (!isRochiImageMediaType(mediaType)) {
      return {
        ok: false,
        error: `Tipo no soportado (${mediaType || "desconocido"}). Usá JPEG, PNG o WebP.`,
      };
    }
    if (!file.url?.trim()) {
      return { ok: false, error: "Archivo sin contenido" };
    }
    const bytes = estimateDataUrlBytes(file.url);
    if (bytes != null && bytes > ROCHI_ATTACHMENT_MAX_BYTES) {
      return {
        ok: false,
        error: `La imagen supera el máximo de ${Math.floor(ROCHI_ATTACHMENT_MAX_BYTES / (1024 * 1024))} MB`,
      };
    }
    images.push({
      type: "file",
      mediaType,
      url: file.url,
      filename: file.filename,
    });
  }

  return { ok: true, images };
}
