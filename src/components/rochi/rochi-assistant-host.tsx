"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { usePathname } from "next/navigation";
import { RochiChatPanel } from "@/components/rochi/rochi-chat-panel";
import { RochiFab } from "@/components/rochi/rochi-fab";
import { useRochiStackClearance } from "@/components/rochi/use-rochi-stack-clearance";
import { flushPendingRochiHighlight } from "@/lib/rochi/emphasize-target";
import { playUiSoftSound } from "@/lib/ui-soft-sound";

type RochiAssistantHostProps = {
  enabled: boolean;
  /** When false, openQuoteFromText tool returns a clear error. */
  quoteFromTextEnabled?: boolean;
};

function setRochiOpen(
  setter: Dispatch<SetStateAction<boolean>>,
  next: boolean,
) {
  setter((prev) => {
    if (prev === next) return prev;
    // Panel whoosh — same family as mobile drawers; respects mute.
    playUiSoftSound("panel", next ? "open" : "close");
    return next;
  });
}

/** Floating Rochi FAB + chat — admin protected layout only. */
export function RochiAssistantHost({
  enabled,
  quoteFromTextEnabled = false,
}: RochiAssistantHostProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useRochiStackClearance(enabled);

  useEffect(() => {
    if (!enabled) return;
    // Immediate + delayed flush covers tab query paint without useSearchParams
    // (avoids Suspense in the admin layout shell).
    flushPendingRochiHighlight();
    const t = window.setTimeout(() => flushPendingRochiHighlight(), 280);
    return () => window.clearTimeout(t);
  }, [enabled, pathname]);

  if (!enabled) return null;

  return (
    <>
      <RochiChatPanel
        open={open}
        onClose={() => setRochiOpen(setOpen, false)}
        quoteFromTextEnabled={quoteFromTextEnabled}
      />
      <RochiFab
        open={open}
        onToggle={() => setRochiOpen(setOpen, !open)}
      />
    </>
  );
}
