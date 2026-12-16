import { AdminModuleLoading } from "@/components/admin/admin-module-loading";
import { SkeletonAdminDashboardPage } from "@/components/ui/skeleton";

/**
 * Content column only — real AdminNav already painted by layout (menu-first).
 * Full shell skeleton belongs in `admin/loading.tsx` (before layout auth).
 */
export default function AdminLoading() {
  return (
    <AdminModuleLoading path="/admin">
      <SkeletonAdminDashboardPage />
    </AdminModuleLoading>
  );
}
