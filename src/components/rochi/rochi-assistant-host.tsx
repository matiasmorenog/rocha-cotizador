"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { RochiChatPanel } from "@/components/rochi/rochi-chat-panel";
import { RochiFab } from "@/components/rochi/rochi-fab";
import { useRochiStackClearance } from "@/components/rochi/use-rochi-stack-clearance";
import { flushPendingRochiHighlight } from "@/lib/rochi/emphasize-target";

type RochiAssistantHostProps = {
  enabled: boolean;
};

/** Floating Rochi FAB + chat — admin protected layout only. */
export function RochiAssistantHost({ enabled }: RochiAssistantHostProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useRochiStackClearance(enabled);

  useEffect(() => {
    if (!enabled) return;
    // Retries inside emphasize cover tab query / Suspense mount lag.
    flushPendingRochiHighlight();
  }, [enabled, pathname]);

  if (!enabled) return null;

  return (
    <>
      <RochiChatPanel open={open} onClose={() => setOpen(false)} />
      <RochiFab open={open} onToggle={() => setOpen((v) => !v)} />
    </>
  );
}
