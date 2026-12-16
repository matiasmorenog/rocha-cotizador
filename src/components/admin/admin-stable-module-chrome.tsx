"use client";

import { useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { AdminDashboardHeaderActions } from "@/components/admin/admin-dashboard-header-actions";
import { AdminModulePageHeader } from "@/components/admin/admin-module-page-header";
import { CotizacionesTransitionLink } from "@/components/admin/cotizaciones-route-transition";
import { StockRecountTrigger } from "@/components/admin/stock-recount-form";
import { adminModuleChromeForPath } from "@/lib/admin-module-chrome";
import { staffHasPermission } from "@/lib/staff-permissions";
import type { StockModuleKey } from "@/lib/stock-product-kind-shared";
import {
  stockDraftKey,
  useModalDraftStore,
} from "@/stores/modal-draft-store";

/** Price-list detail keeps its own dynamic title inside the page body. */
function isPriceListDetailPath(path: string) {
  return /^\/admin\/listas-precios\/[^/]+\/?$/.test(path);
}

function isStockPath(path: string) {
  return (
    path.startsWith("/admin/stock") ||
    path.startsWith("/admin/desperdicios") ||
    path.startsWith("/admin/consumibles") ||
    path.startsWith("/admin/mermas")
  );
}

/** Local copy — avoid importing admin-stock-data (server cache) into this client module. */
function stockModuleFromTabParam(tab: string | null): StockModuleKey {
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

function StockChromeActions({ stockModule }: { stockModule: StockModuleKey }) {
  const draftKey = stockDraftKey("admin", stockModule);
  const sessionActive = useModalDraftStore(
    (s) => s.stock[draftKey]?.sessionActive ?? false,
  );
  const itemCount = useModalDraftStore(
    (s) => s.stock[draftKey]?.lines.length ?? 0,
  );
  const pending = sessionActive && itemCount > 0;
  const patchStock = useModalDraftStore((s) => s.patchStock);

  const toggleOpen = useCallback(() => {
    const prev = useModalDraftStore.getState().stock[draftKey]?.open ?? false;
    patchStock(draftKey, { open: !prev });
  }, [draftKey, patchStock]);

  return (
    <StockRecountTrigger
      pending={pending}
      itemCount={itemCount}
      onClick={toggleOpen}
    />
  );
}

/**
 * One stable header shell outside RoutePendingShell / RouteViewEnter.
 * Title text soft-crossfades on section change; body alone swaps skeleton→data.
 */
export function AdminStableModuleChrome() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (isPriceListDetailPath(pathname)) return null;

  if (isStockPath(pathname)) {
    return (
      <AdminModulePageHeader
        title="Stock"
        description="Desperdicios, consumibles y activos del local por sucursal."
        titleClassName="text-xl font-semibold text-neutral-900"
        actions={
          <StockChromeActions
            stockModule={stockModuleFromTabParam(searchParams.get("tab"))}
          />
        }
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
