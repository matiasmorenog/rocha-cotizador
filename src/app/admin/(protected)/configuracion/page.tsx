import { Suspense } from "react";
import { requireStaffPermission } from "@/lib/session";
import { staffHasPermission } from "@/lib/staff-permissions";
import { getRochaSubscriptionStatus } from "@/lib/subscription-payments";
import { isSubscriptionBillingEnabled } from "@/lib/subscription-billing";
import { parseConfigTab } from "@/lib/admin-config-tabs";
import { PushNotificationsSettings } from "@/components/admin/push-notifications-settings";
import { OrderCutoffSettingsSection } from "@/components/admin/order-cutoff-settings-section";
import { OrderCutoffSettingsSectionSkeleton } from "@/components/admin/order-cutoff-settings-section-skeleton";
import { SubscriptionStatusSection } from "@/components/admin/subscription-status-section";
import { WhatsAppSettingsSection } from "@/components/admin/whatsapp-settings-section";
import { WhatsAppSettingsSectionSkeleton } from "@/components/admin/whatsapp-settings-section-skeleton";
import { AdminChangeEmailForm } from "@/components/account/admin-change-email-form";
import { AdminPasskeysPanel } from "@/components/account/admin-passkeys-panel";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { PwaInstallSettingsCard } from "@/components/pwa/pwa-install-settings-card";
import { listPasskeysForOwner } from "@/lib/webauthn/credentials";

type SearchParams = Promise<{ tab?: string }>;

export default async function AdminConfigPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const tab = parseConfigTab(params.tab);
  const session = await requireStaffPermission("account");
  const canEditAppSettings = staffHasPermission(session.user.permissions, "settings");
  const canViewPayments = canEditAppSettings;
  const canRegisterPayments =
    Boolean(session.user.isSuperuser) && !session.user.staffPreview;
  const subscriptionStatus =
    tab === "servicio" && isSubscriptionBillingEnabled()
      ? await getRochaSubscriptionStatus()
      : null;
  const passkeys =
    tab === "cuenta"
      ? await listPasskeysForOwner("USER", session.user.id)
      : [];

  if (tab === "cotizaciones") {
    // Reachable only while ORDER_CUTOFF_ENFORCEMENT_ENABLED is true
    // (`parseConfigTab` hides/redirects when paused).
    return (
      <section className="max-w-2xl rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Cotizaciones
        </h2>
        {canEditAppSettings ? (
          <Suspense fallback={<OrderCutoffSettingsSectionSkeleton />}>
            <OrderCutoffSettingsSection />
          </Suspense>
        ) : (
          <p className="text-sm text-neutral-600">
            No tenés permiso para editar la configuración de cotizaciones.
          </p>
        )}
      </section>
    );
  }

  if (tab === "notificaciones") {
    return (
      <section className="max-w-2xl rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Notificaciones
        </h2>
        <div className="space-y-4">
          {canEditAppSettings ? (
            <Suspense fallback={<WhatsAppSettingsSectionSkeleton />}>
              <WhatsAppSettingsSection />
            </Suspense>
          ) : null}
          <PushNotificationsSettings />
        </div>
      </section>
    );
  }

  if (tab === "servicio" && subscriptionStatus) {
    return (
      <SubscriptionStatusSection
        status={subscriptionStatus}
        canViewPayments={canViewPayments}
        canRegisterPayments={canRegisterPayments}
      />
    );
  }

  if (tab === "app") {
    return (
      <section className="w-full max-w-lg rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          App
        </h2>
        <p className="mb-4 text-sm text-neutral-600">
          Instalá Rocha Cotizador en el celular o escritorio.
        </p>
        <PwaInstallSettingsCard />
      </section>
    );
  }

  return (
    <section className="w-full max-w-lg rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-500">
        Mi cuenta
      </h2>
      <p className="mb-4 text-sm text-neutral-600">
        {session.user.name ?? "Usuario"}
        {session.user.email ? ` · ${session.user.email}` : null}
      </p>
      <div className="space-y-4">
        <div data-rochi-target="passkeys">
          <AdminPasskeysPanel
            initialPasskeys={passkeys.map((p) => ({
              id: p.id,
              friendlyName: p.friendlyName,
              deviceType: p.deviceType,
              backedUp: p.backedUp,
              createdAt: p.createdAt.toISOString(),
              lastUsedAt: p.lastUsedAt?.toISOString() ?? null,
            }))}
            registrationBlocked={Boolean(session.user.mustChangePassword)}
            registrationBlockedReason={
              session.user.mustChangePassword
                ? "Cambiá tu contraseña (PIN inicial) antes de agregar un acceso biométrico."
                : undefined
            }
          />
        </div>
        <div
          data-rochi-target="change-email"
          className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-3 text-sm text-neutral-800"
        >
          <p className="font-semibold text-neutral-900">Cambiar email</p>
          <p className="mt-1 text-neutral-600">
            Actualizá el email con el que ingresás al panel.
          </p>
          <div className="mt-3">
            {session.user.email ? (
              <AdminChangeEmailForm
                currentEmail={session.user.email}
                className="w-full"
              />
            ) : (
              <p className="text-sm text-neutral-500">
                No hay email asociado a esta cuenta.
              </p>
            )}
          </div>
        </div>
        <div
          data-rochi-target="change-password"
          className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-3 text-sm text-neutral-800"
        >
          <p className="font-semibold text-neutral-900">Cambiar contraseña</p>
          <p className="mt-1 text-neutral-600">
            Elegí una contraseña segura para proteger tu cuenta.
          </p>
          <div className="mt-3">
            <ChangePasswordForm
              apiPath="/api/admin/account/password"
              showPinHint={false}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
