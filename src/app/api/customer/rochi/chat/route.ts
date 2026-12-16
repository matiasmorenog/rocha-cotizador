import {
  convertToModelMessages,
  gateway,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { auth } from "@/lib/auth";
import {
  isRochiCustomerEnabled,
  ROCHI_MAX_CHARS,
  rochiModelId,
} from "@/lib/rochi/flag";
import {
  ROCHI_CUSTOMER_RATE_LIMIT,
  ROCHI_MAX_STEPS,
} from "@/lib/rochi/constants";
import { takeRochiRateLimit } from "@/lib/rochi/rate-limit";
import {
  lastUserTextFromParts,
  looksLikePedidoText,
} from "@/lib/rochi/pedido-detect";
import { rochiCustomerSystemPrompt } from "@/lib/rochi/system-prompt";
import { loadRochiCustomerContext } from "@/lib/rochi/customer-scope";
import { createRochiCustomerTools } from "@/lib/rochi/customer-tools";
import { validateRochiAttachmentParts } from "@/lib/rochi/attachments";

export const maxDuration = 60;

/** Customer Rochi — scope comes from the session only (see customer-scope.ts). */
export async function POST(req: Request) {
  if (!isRochiCustomerEnabled()) {
    return Response.json(
      { error: "Asistente Rochi deshabilitado" },
      { status: 403 },
    );
  }

  const session = await auth();
  const customerId =
    session?.user?.role === "CUSTOMER" ? session.user.customerId : null;
  if (!customerId) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const limited = takeRochiRateLimit(
    `rochi-customer:${customerId}`,
    ROCHI_CUSTOMER_RATE_LIMIT,
  );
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
      { error: "Rochi no está disponible en este momento." },
      { status: 503 },
    );
  }

  const ctx = await loadRochiCustomerContext(customerId);
  if (!ctx) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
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

  const tools = createRochiCustomerTools(ctx);

  let system = rochiCustomerSystemPrompt(ctx);
  if (looksLikePedidoText(lastUserText)) {
    system += `

IMPORTANTE — el último mensaje PARECE UN PEDIDO (ítems + cantidades). En este turno llamá prepareQuoteDraft con el texto completo y después confirmá en una frase corta.`;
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
