import { NextResponse } from "next/server";
import { requireCustomerApi } from "@/lib/customer-api-auth";
import { listPasskeysForOwner } from "@/lib/webauthn/credentials";

/** List passkeys for the signed-in customer (self-manage). */
export async function GET() {
  const ctx = await requireCustomerApi();
  if (!ctx) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const passkeys = await listPasskeysForOwner("CUSTOMER", ctx.customerId);
  return NextResponse.json({
    passkeys: passkeys.map((p) => ({
      id: p.id,
      friendlyName: p.friendlyName,
      deviceType: p.deviceType,
      backedUp: p.backedUp,
      createdAt: p.createdAt.toISOString(),
      lastUsedAt: p.lastUsedAt?.toISOString() ?? null,
    })),
  });
}
