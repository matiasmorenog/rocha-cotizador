import { isSubscriptionBillingEnabled } from "@/lib/subscription-billing";

export type ConfigTab = "notificaciones" | "servicio" | "cuenta" | "app";

/** All config tabs including paused ones (for typing / deep links). */
export const ALL_CONFIG_TABS: ConfigTab[] = [
  "notificaciones",
  "servicio",
  "cuenta",
  "app",
];

/**
 * Visible config tabs —
 * Servicio hidden when subscription billing is off (demo / dev).
 */
export const CONFIG_TABS: ConfigTab[] = ALL_CONFIG_TABS.filter((tab) => {
  if (tab === "servicio" && !isSubscriptionBillingEnabled()) return false;
  return true;
});

/** Always the first visible tab. */
export const DEFAULT_CONFIG_TAB: ConfigTab = CONFIG_TABS[0] ?? "cuenta";

export function isConfigTab(value: string): value is ConfigTab {
  return (CONFIG_TABS as string[]).includes(value);
}

export function parseConfigTab(tab?: string): ConfigTab {
  if (tab && isConfigTab(tab)) return tab;
  return DEFAULT_CONFIG_TAB;
}
