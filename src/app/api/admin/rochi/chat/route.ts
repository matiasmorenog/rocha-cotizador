import {
  convertToModelMessages,
  gateway,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { requireStaffApi, getEffectiveStaffPermissions } from "@/lib/api-auth";
import {
  isRochiEnabled,
  ROCHI_MAX_CHARS,
  rochiModelId,
} from "@/lib/rochi/flag";
import {
  ROCHI_MAX_CHARS_WITH_ATTACHMENT,
  ROCHI_MAX_STEPS,
} from "@/lib/rochi/constants";
import { enrichMessagesWithAttachments } from "@/lib/rochi/enrich-messages-with-attachments";
import { takeRochiRateLimit } from "@/lib/rochi/rate-limit";
import { ROCHI_SYSTEM_PROMPT } from "@/lib/rochi/system-prompt";
import { createRochiTools } from "@/lib/rochi/tools";

export const maxDuration = 90;

export async function POST(req: Request) {
  if (!isRochiEnabled()) {
    return Response.json(
      { error: "Asistente Rochi deshabilitado" },
      { status: 403 },
    );
  }

  const session = await requireStaffApi();
  if (!session?.user?.id) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const limited = takeRochiRateLimit(`rochi:${session.user.id}`);
  if (!limited.ok) {
    return Response.json(
      { error: "Demasiadas solicitudes. Probá de nuevo en unos minutos." },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  if (
    !process.env.AI_GATEWAY_API_KEY?.trim() &&
    process.env.VERCEL !== "1"
  ) {
    return Response.json(
      {
        error:
          "AI Gateway no configurado. Agregá AI_GATEWAY_API_KEY (local).",
      },
      { status: 503 },
    );
  }

  let body: { messages?: UIMessage[] };
  try {
    body = (await req.json()) as { messages?: UIMessage[] };
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const messages = body.messages ?? [];
  if (messages.length === 0) {
    return Response.json({ error: "Sin mensajes" }, { status: 400 });
  }

  const enriched = await enrichMessagesWithAttachments(messages);
  if (!enriched.ok) {
    return Response.json(
      { error: enriched.error },
      { status: enriched.status },
    );
  }

  const modelMessages = enriched.messages;

  const rawLastUser = [...messages].reverse().find((m) => m.role === "user");
  const hadAttachments = Boolean(
    rawLastUser?.parts?.some((p) => p.type === "file"),
  );
  const lastUser = [...modelMessages].reverse().find((m) => m.role === "user");
  if (lastUser) {
    const text =
      lastUser.parts
        ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join("") ?? "";
    const maxChars = hadAttachments
      ? ROCHI_MAX_CHARS_WITH_ATTACHMENT
      : ROCHI_MAX_CHARS;
    if (!hadAttachments && text.length > ROCHI_MAX_CHARS) {
      return Response.json(
        {
          error: `El mensaje supera el máximo de ${ROCHI_MAX_CHARS} caracteres`,
        },
        { status: 413 },
      );
    }
    if (text.length > maxChars) {
      return Response.json(
        {
          error: `El mensaje (incluye OCR del adjunto) supera el máximo de ${maxChars} caracteres`,
        },
        { status: 413 },
      );
    }
    if (!text.trim()) {
      return Response.json(
        {
          error:
            "Mensaje vacío. Escribí algo o adjuntá una foto/PDF del pedido.",
        },
        { status: 400 },
      );
    }
  }

  const permissions = getEffectiveStaffPermissions(session);
  const tools = createRochiTools({ permissions });

  const result = streamText({
    model: gateway(rochiModelId()),
    system: ROCHI_SYSTEM_PROMPT,
    messages: await convertToModelMessages(modelMessages, { tools }),
    tools,
    stopWhen: stepCountIs(ROCHI_MAX_STEPS),
  });

  return result.toUIMessageStreamResponse({
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
