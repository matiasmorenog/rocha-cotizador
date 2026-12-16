import type { ReactNode } from "react";

/**
 * Segment loading body only — section title lives in AdminStableModuleChrome
 * (outside RouteViewEnter / pending cover).
 */
export function AdminModuleLoading({
  children,
}: {
  /** @deprecated path kept optional for call-site compat; chrome is stable. */
  path?: string;
  children: ReactNode;
}) {
  return <>{children}</>;
}
