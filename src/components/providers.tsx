"use client";

import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import { ClientBuildGuard } from "@/components/client-build-guard";
import { PwaSwRegister } from "@/components/pwa-sw-register";
import { RouteLoadingOverlay } from "@/components/route-loading-overlay";
import { UiSoftSoundUnlock } from "@/components/ui-soft-sound-unlock";
import { RouteLoadingProvider } from "@/lib/route-loading-context";

export function Providers({
  children,
  isStaff,
  session,
}: {
  children: React.ReactNode;
  isStaff: boolean;
  /** Server session — skips client /api/auth/session on first paint after refresh. */
  session: Session | null;
}) {
  return (
    <SessionProvider session={session}>
      <AdminThemeProvider isStaff={isStaff}>
        <RouteLoadingProvider>
          <ClientBuildGuard />
          <PwaSwRegister />
          <UiSoftSoundUnlock />
          {/*
            Mount eagerly (no Suspense/`useSearchParams`) so first-load pending
            covers before route-view-enter can burn on the loading skeleton.
          */}
          <RouteLoadingOverlay />
          {children}
        </RouteLoadingProvider>
      </AdminThemeProvider>
    </SessionProvider>
  );
}
