import { AdminPasskeysPanel } from "@/components/account/admin-passkeys-panel";
import { CustomerChangePasswordForm } from "@/components/account/customer-change-password-form";
import { PwaInstallSettingsCard } from "@/components/pwa/pwa-install-settings-card";
import { requireCustomerSession } from "@/lib/session";
import { db } from "@/lib/db";
import { listPasskeysForOwner } from "@/lib/webauthn/credentials";

/** Async cuenta panel — single customer lookup, streamed after header. */
export async function CustomerCuentaConfigLoader() {
  const session = await requireCustomerSession();
  const customerId = session.user.customerId!;
  const [customer, passkeys] = await Promise.all([
    db.customer.findUnique({
      where: { id: customerId },
      select: { mustChangePassword: true },
    }),
    listPasskeysForOwner("CUSTOMER", customerId),
  ]);

  const mustChange = Boolean(customer?.mustChangePassword);

  return (
    <section className="w-full max-w-lg rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-500">
        Mi cuenta
      </h2>
      <p className="mb-4 text-sm text-neutral-600">
        Actualizá la contraseña con la que ingresás al cotizador.
      </p>

      <div className="space-y-4">
        <PwaInstallSettingsCard />
        <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-3 text-sm text-neutral-800">
          <p className="font-semibold text-neutral-900">Cambiar contraseña</p>
          <p className="mt-1 text-neutral-600">
            Elegí una contraseña segura. Si todavía usás el PIN inicial, ingresalo
            como contraseña actual.
          </p>
          <div className="mt-3 space-y-3">
            {mustChange ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Todavía usás el PIN inicial. Cambialo por una contraseña antes
                de agregar huella / Face ID / PIN.
              </p>
            ) : null}
            <CustomerChangePasswordForm />
          </div>
        </div>

        <AdminPasskeysPanel
          apiBase="/api/customer/passkeys"
          registrationBlocked={mustChange}
          registrationBlockedReason={
            mustChange
              ? "Cambiá tu PIN inicial por una contraseña antes de agregar un passkey."
              : undefined
          }
          initialPasskeys={passkeys.map((p) => ({
            id: p.id,
            friendlyName: p.friendlyName,
            deviceType: p.deviceType,
            backedUp: p.backedUp,
            createdAt: p.createdAt.toISOString(),
            lastUsedAt: p.lastUsedAt?.toISOString() ?? null,
          }))}
        />
      </div>
    </section>
  );
}
