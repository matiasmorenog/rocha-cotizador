"use client";

import { useLayoutEffect } from "react";
import { getAdminBottomStackEl } from "@/components/admin/admin-bottom-stack";

/** CSS var consumed by `.rochi-fab` / `.rochi-chat-panel` bottom offset. */
export const ROCHI_STACK_CLEARANCE_VAR = "--rochi-stack-clearance";

/**
 * When admin toasts/draft chips fill `#rocha-admin-bottom-stack`, lift Rochi
 * FAB + chat above that column so they never sit under the toast viewport.
 */
export function useRochiStackClearance(enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return;

    const root = document.documentElement;

    const apply = (px: number) => {
      root.style.setProperty(ROCHI_STACK_CLEARANCE_VAR, `${Math.max(0, px)}px`);
    };

    const measure = () => {
      const stack = getAdminBottomStackEl();
      if (!stack) {
        apply(0);
        return;
      }
      // Scroll height collapses with slot animation; clientHeight follows visible box.
      apply(stack.getBoundingClientRect().height);
    };

    measure();

    const stack = getAdminBottomStackEl();
    if (!stack) return;

    const ro = new ResizeObserver(() => measure());
    ro.observe(stack);

    // Slot open/close also mutates subtree without always resizing the host
    // in the same frame — watch child list too.
    const mo = new MutationObserver(() => measure());
    mo.observe(stack, { childList: true, subtree: true, attributes: true });

    return () => {
      ro.disconnect();
      mo.disconnect();
      root.style.removeProperty(ROCHI_STACK_CLEARANCE_VAR);
    };
  }, [enabled]);
}
