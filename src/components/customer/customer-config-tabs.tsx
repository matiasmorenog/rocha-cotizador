"use client";

import { SolapasTabList, SolapasTabLink } from "@/components/ui/solapas-tabs";
import { useSearchParams } from "next/navigation";
import {
  CUSTOMER_CONFIG_TABS,
  parseCustomerConfigTab,
  type CustomerConfigTab,
} from "@/lib/customer-config-tabs";

const TAB_LABELS: Record<CustomerConfigTab, string> = {
  cuenta: "Cuenta",
  app: "App",
};

function tabHref(tab: CustomerConfigTab) {
  return `/cuenta/configuracion?tab=${tab}`;
}

export function CustomerConfigTabs() {
  const searchParams = useSearchParams();
  const active = parseCustomerConfigTab(searchParams.get("tab") ?? undefined);

  return (
    <SolapasTabList activeKey={active} aria-label="Configuración">
      {CUSTOMER_CONFIG_TABS.map((id) => (
        <SolapasTabLink
          key={id}
          href={tabHref(id)}
          selected={active === id}
          scroll={false}
        >
          {TAB_LABELS[id]}
        </SolapasTabLink>
      ))}
    </SolapasTabList>
  );
}
