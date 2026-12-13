import { NextResponse } from "next/server";
import { requireCustomerApi } from "@/lib/customer-api-auth";
import { db } from "@/lib/db";
import {
  assertPasskeyRegistrationAllowed,
  createCustomerRegistrationOptions,
} from "@/lib/webauthn/customer-passkeys";

export async function POST() {
  const ctx = await requireCustomerApi();
  if (!ctx) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const gate = assertPasskeyRegistrationAllowed({
    mustChangePassword: ctx.session.user.mustChangePassword,
  });
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: 403 });
  }

  const customer = await db.customer.findUnique({
    where: { id: ctx.customerId },
    select: { code: true, name: true, active: true },
  });
  if (!customer?.active) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const options = await createCustomerRegistrationOptions({
      customerId: ctx.customerId,
      code: customer.code,
      displayName: customer.name,
    });
    return NextResponse.json(options);
  } catch (err) {
    console.error("[passkeys] customer register options failed", err);
    return NextResponse.json(
      { error: "No se pudieron preparar las opciones de passkey" },
      { status: 500 },
    );
  }
}
