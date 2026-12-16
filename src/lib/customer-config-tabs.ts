export type CustomerConfigTab = "cuenta" | "app";

export const CUSTOMER_CONFIG_TABS: CustomerConfigTab[] = ["cuenta", "app"];

export const DEFAULT_CUSTOMER_CONFIG_TAB: CustomerConfigTab = "cuenta";

export function isCustomerConfigTab(value: string): value is CustomerConfigTab {
  return (CUSTOMER_CONFIG_TABS as string[]).includes(value);
}

export function parseCustomerConfigTab(tab?: string): CustomerConfigTab {
  if (tab && isCustomerConfigTab(tab)) return tab;
  return DEFAULT_CUSTOMER_CONFIG_TAB;
}
