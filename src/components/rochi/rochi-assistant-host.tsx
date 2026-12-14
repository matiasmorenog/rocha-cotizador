"use client";

import { useState } from "react";
import { RochiChatPanel } from "@/components/rochi/rochi-chat-panel";
import { RochiFab } from "@/components/rochi/rochi-fab";
import { useRochiStackClearance } from "@/components/rochi/use-rochi-stack-clearance";

type RochiAssistantHostProps = {
  enabled: boolean;
};

/** Floating Rochi FAB + chat — admin protected layout only. */
export function RochiAssistantHost({ enabled }: RochiAssistantHostProps) {
  const [open, setOpen] = useState(false);
  useRochiStackClearance(enabled);

  if (!enabled) return null;

  return (
    <>
      <RochiChatPanel open={open} onClose={() => setOpen(false)} />
      <RochiFab open={open} onToggle={() => setOpen((v) => !v)} />
    </>
  );
}
