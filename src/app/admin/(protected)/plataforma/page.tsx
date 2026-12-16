import { Suspense } from "react";
import { PlatformPaymentsPanel } from "@/components/admin/platform-payments-panel";
import { SkeletonAdminPriceListsBody } from "@/components/ui/skeleton";
import { getSubscriptionPayments } from "@/lib/subscription-payments";
import { requireStaffPermission } from "@/lib/session";

async function PlataformaBody({ canRegister }: { canRegister: boolean }) {
  const payments = await getSubscriptionPayments();
  return (
    <PlatformPaymentsPanel payments={payments} canRegister={canRegister} />
  );
}

export default async function PlatformPaymentsPage() {
  const session = await requireStaffPermission("settings");
  const canRegister =
    Boolean(session.user.isSuperuser) && !session.user.staffPreview;

  return (
    <Suspense fallback={<SkeletonAdminPriceListsBody />}>
      <PlataformaBody canRegister={canRegister} />
    </Suspense>
  );
}
