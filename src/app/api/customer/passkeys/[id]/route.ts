import { NextResponse } from "next/server";
import { requireCustomerApi } from "@/lib/customer-api-auth";
import { revokePasskeyForOwner } from "@/lib/webauthn/credentials";

type RouteContext = { params: Promise<{ id: string }> };

/** Self-revoke one of the signed-in customer's passkeys. */
export async function DELETE(_req: Request, context: RouteContext) {
  const ctx = await requireCustomerApi();
  if (!ctx) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const ok = await revokePasskeyForOwner({
    passkeyId: id,
    ownerType: "CUSTOMER",
    ownerId: ctx.customerId,
  });
  if (!ok) {
    return NextResponse.json(
      { error: "Passkey no encontrado" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
