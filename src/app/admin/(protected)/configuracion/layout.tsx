import { Suspense } from "react";
import { ConfigHashRedirect } from "@/components/admin/config-hash-redirect";
import {
  ConfigTabPanel,
  ConfigTabTransition,
} from "@/components/admin/config-tab-transition";
import { ConfigTabs } from "@/components/admin/config-tabs";

export default function AdminConfigLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConfigTabTransition>
      <div className="space-y-6">
        <Suspense fallback={null}>
          <ConfigHashRedirect />
        </Suspense>

        <Suspense fallback={null}>
          <ConfigTabs />
        </Suspense>

        <ConfigTabPanel>{children}</ConfigTabPanel>
      </div>
    </ConfigTabTransition>
  );
}
