/**
 * Rochi chat attachment guards (images + PDF).
 * Bytes stay request-scoped — no Blob / DB persistence.
 */

export const ROCHI_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;
export const ROCHI_ATTACHMENT_MAX_FILES = 3;

export const ROCHI_ATTACHMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type RochiAttachmentMime =
  (typeof ROCHI_ATTACHMENT_MIME_TYPES)[number];

const MIME_SET = new Set<string>(ROCHI_ATTACHMENT_MIME_TYPES);

export function isRochiAttachmentMime(
  mediaType: string | null | undefined,
): mediaType is RochiAttachmentMime {
  if (!mediaType) return false;
  return MIME_SET.has(mediaType.trim().toLowerCase());
}

export function rochiAttachmentAcceptAttr(): string {
  return ROCHI_ATTACHMENT_MIME_TYPES.join(",");
}

/** Approximate decoded byte length of a data URL payload. */
export function approxBytesFromDataUrl(url: string): number {
  const comma = url.indexOf(",");
  if (comma < 0) return 0;
  const meta = url.slice(0, comma);
  const payload = url.slice(comma + 1);
  if (meta.includes(";base64")) {
    const padding = payload.endsWith("==")
      ? 2
      : payload.endsWith("=")
        ? 1
        : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  try {
    return decodeURIComponent(payload).length;
  } catch {
    return payload.length;
  }
}

export function base64FromDataUrl(url: string): string | null {
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const meta = url.slice(0, comma);
  const payload = url.slice(comma + 1);
  if (!meta.includes(";base64")) return null;
  return payload;
}

export type ValidatedRochiAttachment = {
  mediaType: RochiAttachmentMime;
  filename: string;
  dataUrl: string;
  base64: string;
  byteLength: number;
};

export type RochiAttachmentValidationError = {
  code:
    | "too_many"
    | "empty"
    | "bad_mime"
    | "too_large"
    | "bad_data_url"
    | "missing_url";
  message: string;
};

export function validateRochiAttachments(
  files: Array<{
    mediaType?: string | null;
    filename?: string | null;
    url?: string | null;
  }>,
):
  | { ok: true; files: ValidatedRochiAttachment[] }
  | { ok: false; error: RochiAttachmentValidationError } {
  if (files.length === 0) {
    return {
      ok: false,
      error: {
        code: "empty",
        message: "No hay adjuntos",
      },
    };
  }
  if (files.length > ROCHI_ATTACHMENT_MAX_FILES) {
    return {
      ok: false,
      error: {
        code: "too_many",
        message: `Máximo ${ROCHI_ATTACHMENT_MAX_FILES} adjuntos por mensaje`,
      },
    };
  }

  const out: ValidatedRochiAttachment[] = [];
  for (const file of files) {
    const mediaType = file.mediaType?.trim().toLowerCase() ?? "";
    if (!isRochiAttachmentMime(mediaType)) {
      return {
        ok: false,
        error: {
          code: "bad_mime",
          message:
            "Solo se permiten JPEG, PNG, WebP o PDF (foto o pedido escaneado)",
        },
      };
    }
    const url = file.url?.trim() ?? "";
    if (!url.startsWith("data:")) {
      return {
        ok: false,
        error: {
          code: "missing_url",
          message: "Adjunto inválido (falta data URL)",
        },
      };
    }
    const byteLength = approxBytesFromDataUrl(url);
    if (byteLength <= 0) {
      return {
        ok: false,
        error: {
          code: "bad_data_url",
          message: "Adjunto vacío o ilegible",
        },
      };
    }
    if (byteLength > ROCHI_ATTACHMENT_MAX_BYTES) {
      const mb = Math.round(ROCHI_ATTACHMENT_MAX_BYTES / (1024 * 1024));
      return {
        ok: false,
        error: {
          code: "too_large",
          message: `Cada adjunto debe pesar menos de ${mb} MB`,
        },
      };
    }
    const base64 = base64FromDataUrl(url);
    if (!base64) {
      return {
        ok: false,
        error: {
          code: "bad_data_url",
          message: "Adjunto debe enviarse como data URL base64",
        },
      };
    }
    out.push({
      mediaType,
      filename: (file.filename?.trim() || "adjunto").slice(0, 180),
      dataUrl: url,
      base64,
      byteLength,
    });
  }
  return { ok: true, files: out };
}
