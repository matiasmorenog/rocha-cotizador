import { Suspense } from "react";
import { AdminDashboardMetrics } from "@/components/admin/admin-dashboard-metrics";
import { SkeletonAdminDashboardMetrics } from "@/components/ui/skeleton";
import { parseQuoteActivityPeriod } from "@/lib/admin-quote-activity";
import { isSuperuserRole } from "@/lib/platform-owner";
import { requireStaffSession } from "@/lib/session";
import { isStaffAdmin, staffHasPermission } from "@/lib/staff-permissions";

/** Dynamic shell; dashboard payload uses tagged Data Cache (TTL 24h, bust on quote create / wipe). */
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ chart?: string }>;
}) {
  const session = await requireStaffSession();
  const isAdmin = isStaffAdmin(session.user.role) || isSuperuserRole(session.user.role);
  const canQuotes = staffHasPermission(session.user.permissions, "quotes");

  const { chart: chartParam } = await searchParams;
  const chartPeriod = parseQuoteActivityPeriod(chartParam);

  return (
    <Suspense fallback={<SkeletonAdminDashboardMetrics showChart={isAdmin} />}>
      <AdminDashboardMetrics
        canQuotes={canQuotes}
        isAdmin={isAdmin}
        chartPeriod={chartPeriod}
        userId={session.user.id}
      />
    </Suspense>
  );
}
