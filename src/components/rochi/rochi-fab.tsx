"use client";

import { RochiAvatar } from "@/components/rochi/rochi-avatar";
import { cn } from "@/lib/utils";

type RochiFabProps = {
  open: boolean;
  onToggle: () => void;
  className?: string;
};

export function RochiFab({ open, onToggle, className }: RochiFabProps) {
  return (
    <button
      type="button"
      className={cn("rochi-fab", className)}
      aria-label={open ? "Cerrar Rochi" : "Abrir Rochi"}
      aria-expanded={open}
      aria-controls="rochi-chat-title"
      onClick={onToggle}
    >
      {/* Face toward content (left); chat-header avatar stays unflipped. */}
      <RochiAvatar
        state={open ? "talking" : "idle"}
        size={72}
        className="scale-x-[-1]"
      />
    </button>
  );
}
