"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { AdminDashboardHeaderActions } from "@/components/admin/admin-dashboard-header-actions";
import { AdminModulePageHeader } from "@/components/admin/admin-module-page-header";
import { StockPageHeader } from "@/components/admin/stock-page-header";
import { CotizacionesTransitionLink } from "@/components/admin/cotizaciones-route-transition";
import { adminModuleChromeForPath } from "@/lib/admin-module-chrome";
import { parseStockTab } from "@/lib/admin-stock-data";
import { staffHasPermission } from "@/lib/staff-permissions";
import type { StockModuleKey } from "@/lib/stock-product-kind-shared";

/** Price-list detail keeps its own dynamic title inside the page body. */
function isPriceListDetailPath(path: string) {
  return /^\/admin\/listas-precios\/[^/]+\/?$/.test(path);
}

function stockModuleForTab(tab: ReturnType<typeof parseStockTab>): StockModuleKey {
  if (tab === "consumibles") return "CONSUMABLES";
  if (tab === "activos") return "ACTIVOS";
  return "DESPERDICIOS";
}

function DashboardChromeActions() {
  const { data } = useSession();
  const user = data?.user;
  const canQuotes = staffHasPermission(user?.permissions, "quotes");
  return (
    <AdminDashboardHeaderActions
      canQuotes={canQuotes}
      userId={user?.id}
    />
  );
}

/**
 * Module title stays mounted outside RoutePendingShell / RouteViewEnter so
 * soft-nav + first paint only swap body skeleton → data (no title remount/fade).
 */
export function AdminStableModuleChrome() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (isPriceListDetailPath(pathname)) return null;

  if (
    pathname.startsWith("/admin/stock") ||
    pathname.startsWith("/admin/desperdicios") ||
    pathname.startsWith("/admin/consumibles") ||
    pathname.startsWith("/admin/mermas")
  ) {
    const tab = parseStockTab(searchParams.get("tab") ?? undefined);
    return (
      <StockPageHeader
        title="Stock"
        description="Desperdicios, consumibles y activos del local por sucursal."
        stockModule={stockModuleForTab(tab)}
      />
    );
  }

  const chrome = adminModuleChromeForPath(pathname);
  if (!chrome) return null;

  if (pathname === "/admin" || pathname === "/admin/") {
    return (
      <AdminModulePageHeader
        title={chrome.title}
        description={chrome.description}
        actions={<DashboardChromeActions />}
      />
    );
  }

  if (pathname.startsWith("/admin/cotizaciones/nueva")) {
    return (
      <AdminModulePageHeader
        title={chrome.title}
        description={chrome.description}
        actions={
          <CotizacionesTransitionLink
            href="/admin/cotizaciones"
            className="text-sm text-[var(--brand-primary)] hover:underline"
          >
            Volver al listado
          </CotizacionesTransitionLink>
        }
      />
    );
  }

  return (
    <AdminModulePageHeader
      title={chrome.title}
      description={chrome.description}
    />
  );
}
