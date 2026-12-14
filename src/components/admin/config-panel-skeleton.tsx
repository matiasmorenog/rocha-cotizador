"use client";

import { useSearchParams } from "next/navigation";
import { parseConfigTab } from "@/lib/admin-config-tabs";
import {
  SkeletonAdminConfigAppPanel,
  SkeletonAdminConfigCotizacionesPanel,
  SkeletonAdminConfigCuentaPanel,
  SkeletonAdminConfigNotificacionesPanel,
  SkeletonAdminConfigServicioPanel,
} from "@/components/ui/skeleton";

/** Tab-aware skeleton for `/admin/configuracion` panel transitions (`?tab=`). */
export function ConfigPanelSkeleton() {
  const searchParams = useSearchParams();
  const tab = parseConfigTab(searchParams.get("tab") ?? undefined);

  switch (tab) {
    case "cotizaciones":
      return <SkeletonAdminConfigCotizacionesPanel />;
    case "notificaciones":
      return <SkeletonAdminConfigNotificacionesPanel />;
    case "servicio":
      return <SkeletonAdminConfigServicioPanel />;
    case "app":
      return <SkeletonAdminConfigAppPanel />;
    default:
      return <SkeletonAdminConfigCuentaPanel />;
  }
}
