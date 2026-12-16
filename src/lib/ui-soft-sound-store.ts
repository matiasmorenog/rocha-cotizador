"use client";

import { useSyncExternalStore } from "react";
import {
  readUiSoftSoundEnabled,
  UI_SOFT_SOUND_EVENT,
  toggleUiSoftSoundEnabled as togglePref,
} from "@/lib/ui-soft-sound";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(UI_SOFT_SOUND_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(UI_SOFT_SOUND_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getSnapshot(): boolean {
  return readUiSoftSoundEnabled();
}

function getServerSnapshot(): boolean {
  return true;
}

/** Soft UI sounds enabled (default true). */
export function useUiSoftSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function toggleUiSoftSoundEnabled(): boolean {
  return togglePref();
}
