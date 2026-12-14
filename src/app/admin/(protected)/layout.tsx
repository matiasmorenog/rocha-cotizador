import { requireStaffSession } from "@/lib/session";
import { AdminSoberDark } from "@/components/admin/admin-sober-dark";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminPageSafe } from "@/components/admin/admin-page-safe";
import { AdminPushSafe } from "@/components/admin/admin-push-safe";
import { AdminDraftModalsHost } from "@/components/admin/admin-draft-modals-host";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { getOrderCutoffHourAr } from "@/lib/business-settings";
import { isQuoteFromTextEnabled } from "@/lib/quote-from-text/flag";
import { isRochiEnabled } from "@/lib/rochi/flag";
import { RochiAssistantHost } from "@/components/rochi/rochi-assistant-host";
import type { StaffPermission } from "@/lib/staff-permissions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStaffSession();
  const permissions = (session.user.permissions ?? []) as StaffPermission[];
  const orderCutoffHourAr = await getOrderCutoffHourAr();
  const quoteFromTextEnabled = isQuoteFromTextEnabled();
  const rochiEnabled = isRochiEnabled();

  return (
    <>
      <AdminSoberDark />
      <AdminPushSafe />
      {/* Outside AdminPageSafe / RouteViewEnter — open modal cards survive nav. */}
      <AdminDraftModalsHost
        permissions={permissions}
        orderCutoffHourAr={orderCutoffHourAr}
        quoteFromTextEnabled={quoteFromTextEnabled}
      />
      <AdminShellGate
        nav={
          <AdminNav
            permissions={permissions}
            userName={session.user.name}
            userEmail={session.user.email}
            isSuperuser={Boolean(session.user.isSuperuser)}
          />
        }
      >
        <AdminPageSafe>{children}</AdminPageSafe>
      </AdminShellGate>
      <RochiAssistantHost
        enabled={rochiEnabled}
        quoteFromTextEnabled={quoteFromTextEnabled}
      />
    </>
  );
}
