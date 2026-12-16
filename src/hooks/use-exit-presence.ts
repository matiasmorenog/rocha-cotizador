"use client";

import { useEffect, useRef, useState } from "react";
import {
  playUiSoftSound,
  type UiSoftSoundKind,
} from "@/lib/ui-soft-sound";

/** Keep in sync with `.quote-picker-float-*` duration in globals.css */
export const QUOTE_PICKER_FLOAT_MS = 200;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type Phase = "closed" | "open" | "exiting";

export type ExitPresenceSound = UiSoftSoundKind;

/**
 * Keep mount for `exitMs` after open→false so exit CSS can run.
 * `prefers-reduced-motion: reduce` → unmount instantly.
 * `animKey` bumps on each open (and reopen during exit) to restart enter.
 *
 * Optional `sound`: soft Web Audio cue on closed→open / open→exiting
 * (skipped on initial mount and when reduced-motion).
 */
export function useExitPresence(
  open: boolean,
  exitMs = QUOTE_PICKER_FLOAT_MS,
  options?: { sound?: ExitPresenceSound },
) {
  const sound = options?.sound;
  const [phase, setPhase] = useState<Phase>(open ? "open" : "closed");
  const [animKey, setAnimKey] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);
  const genRef = useRef(0);
  const soundReadyRef = useRef(false);
  const lastSoundPhaseRef = useRef<Phase | null>(null);

  // Adjust phase when `open` flips (React: update state during render from props).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setPhase("open");
      setAnimKey((k) => k + 1);
    } else if (prefersReducedMotion()) {
      setPhase("closed");
    } else {
      setPhase("exiting");
    }
  }

  useEffect(() => {
    if (phase === "open") {
      genRef.current += 1;
      return;
    }
    if (phase !== "exiting") return;

    const gen = ++genRef.current;
    const t = window.setTimeout(() => {
      if (gen !== genRef.current) return;
      setPhase("closed");
    }, exitMs);
    return () => window.clearTimeout(t);
  }, [phase, exitMs]);

  useEffect(() => {
    if (!sound) return;
    // Skip the first observed phase (mount / hydration) — only cue real flips.
    if (!soundReadyRef.current) {
      soundReadyRef.current = true;
      lastSoundPhaseRef.current = phase;
      return;
    }
    const prev = lastSoundPhaseRef.current;
    lastSoundPhaseRef.current = phase;
    if (prev === phase) return;
    if (phase === "open" && prev === "closed") {
      playUiSoftSound(sound, "open");
      return;
    }
    if (phase === "exiting" && prev === "open") {
      playUiSoftSound(sound, "close");
    }
  }, [phase, sound]);

  return {
    present: phase !== "closed",
    exiting: phase === "exiting",
    animKey,
  } as const;
}
