import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminAuthenticationOptions } from "@/lib/webauthn/admin-passkeys";
import { createCustomerAuthenticationOptions } from "@/lib/webauthn/customer-passkeys";

const schema = z.object({
  /** admin (default) | customer */
  audience: z.enum(["admin", "customer"]).optional().default("admin"),
  /** Optional admin email to narrow allowCredentials. */
  email: z.string().email().optional().nullable(),
  /** Optional customer code to narrow allowCredentials. */
  code: z.string().optional().nullable(),
});

/**
 * Public: issue authentication options for admin or customer passkey login.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  try {
    if (parsed.data.audience === "customer") {
      const options = await createCustomerAuthenticationOptions({
        code: parsed.data.code,
      });
      return NextResponse.json(options);
    }

    const options = await createAdminAuthenticationOptions({
      email: parsed.data.email,
    });
    return NextResponse.json(options);
  } catch (err) {
    console.error("[passkeys] auth options failed", err);
    return NextResponse.json(
      { error: "No se pudieron preparar las opciones de passkey" },
      { status: 500 },
    );
  }
}
