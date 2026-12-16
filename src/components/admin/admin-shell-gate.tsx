"use client";

import type { ReactNode } from "react";

/**
 * Admin chrome: paint real AdminNav ASAP; page body / RoutePendingShell
 * owns content skeletons. (Previously hid nav until settle — lost menu-first.)
 */
export function AdminShellGate({
  nav,
  children,
}: {
  nav: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="admin-shell">
      {nav}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
