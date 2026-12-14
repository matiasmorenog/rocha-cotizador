"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SkeletonAdminShellPage } from "@/components/ui/skeleton";
import { useRouteLoading } from "@/lib/route-loading-context";

const BOOT_GRACE_MS = 160;
const BOOT_MAX_MS = 8000;

/**
 * First load / hard refresh: keep real AdminNav hidden until route settle.
 * Soft nav after reveal keeps the live sidebar (content cover only).
 */
export function AdminShellGate({
  nav,
  children,
}: {
  nav: ReactNode;
  children: ReactNode;
}) {
  const { pending } = useRouteLoading();
  const [revealed, setRevealed] = useState(false);
  const sawPendingRef = useRef(false);

  useLayoutEffect(() => {
    if (pending) sawPendingRef.current = true;
  }, [pending]);

  useEffect(() => {
    if (revealed) return;

    if (sawPendingRef.current && !pending) {
      setRevealed(true);
      return;
    }

    if (!pending) {
      const t = window.setTimeout(() => {
        if (!sawPendingRef.current) setRevealed(true);
      }, BOOT_GRACE_MS);
      return () => window.clearTimeout(t);
    }
  }, [pending, revealed]);

  useEffect(() => {
    const t = window.setTimeout(() => setRevealed(true), BOOT_MAX_MS);
    return () => window.clearTimeout(t);
  }, []);

  if (!revealed) {
    return <SkeletonAdminShellPage />;
  }

  return (
    <div className="admin-shell">
      {nav}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
