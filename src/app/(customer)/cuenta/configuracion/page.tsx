import { Suspense } from "react";
import { AdminModulePageHeader } from "@/components/admin/admin-module-page-header";
import { CustomerAppConfigPanel } from "@/components/customer/customer-app-config-panel";
import { CustomerConfigTabs } from "@/components/customer/customer-config-tabs";
import { CustomerCuentaConfigLoader } from "@/components/customer/customer-cuenta-config-loader";
import { SkeletonCustomerCuentaPanel } from "@/components/ui/skeleton";
import { parseCustomerConfigTab } from "@/lib/customer-config-tabs";
import { requireCustomerSession } from "@/lib/session";

export default async function AccountConfigPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requireCustomerSession();
  const { tab: rawTab } = await searchParams;
  const tab = parseCustomerConfigTab(rawTab);

  return (
    <div className="space-y-6">
      <AdminModulePageHeader
        title="Configuración"
        description={`${session.user.name} · código ${session.user.customerCode}`}
      />

      <Suspense fallback={null}>
        <CustomerConfigTabs />
      </Suspense>

      {tab === "app" ? (
        <CustomerAppConfigPanel />
      ) : (
        <Suspense fallback={<SkeletonCustomerCuentaPanel />}>
          <CustomerCuentaConfigLoader />
        </Suspense>
      )}
    </div>
  );
}
