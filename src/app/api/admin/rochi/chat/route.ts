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
import { ROCHI_MAX_STEPS } from "@/lib/rochi/constants";
import { takeRochiRateLimit } from "@/lib/rochi/rate-limit";
import {
  lastUserTextFromParts,
  looksLikePedidoText,
} from "@/lib/rochi/pedido-detect";
import {
  ROCHI_SYSTEM_PROMPT,
  rochiPedidoHandoffAddon,
  rochiQuoteFromTextStatusAddon,
} from "@/lib/rochi/system-prompt";
import { createRochiTools } from "@/lib/rochi/tools";
import { validateRochiAttachmentParts } from "@/lib/rochi/attachments";
import { isQuoteFromTextEnabled } from "@/lib/quote-from-text/flag";

export const maxDuration = 60;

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

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  let lastUserText = "";
  if (lastUser) {
    const parts = lastUser.parts ?? [];
    lastUserText = lastUserTextFromParts(parts);
    if (lastUserText.length > ROCHI_MAX_CHARS) {
      return Response.json(
        {
          error: `El mensaje supera el máximo de ${ROCHI_MAX_CHARS} caracteres`,
        },
        { status: 413 },
      );
    }

    const attachmentCheck = validateRochiAttachmentParts(parts);
    if (!attachmentCheck.ok) {
      return Response.json(
        { error: attachmentCheck.error },
        { status: 400 },
      );
    }
  }

  const permissions = getEffectiveStaffPermissions(session);
  const tools = createRochiTools({ permissions });
  const quoteFromTextEnabled = isQuoteFromTextEnabled();

  let system = ROCHI_SYSTEM_PROMPT + rochiQuoteFromTextStatusAddon(quoteFromTextEnabled);
  if (looksLikePedidoText(lastUserText)) {
    system += rochiPedidoHandoffAddon({ quoteFromTextEnabled });
  }

  const result = streamText({
    model: gateway(rochiModelId()),
    system,
    messages: await convertToModelMessages(messages, { tools }),
    tools,
    stopWhen: stepCountIs(ROCHI_MAX_STEPS),
  });

  return result.toUIMessageStreamResponse({
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
