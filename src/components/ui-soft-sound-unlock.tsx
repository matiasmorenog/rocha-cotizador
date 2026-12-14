"use client";

import { useEffect } from "react";
import { bindUiSoftSoundUnlock } from "@/lib/ui-soft-sound";

/** Mount once under Providers — unlocks Web Audio on first gesture. */
export function UiSoftSoundUnlock() {
  useEffect(() => bindUiSoftSoundUnlock(), []);
  return null;
}
