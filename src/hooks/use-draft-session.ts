"use client";

import { useCallback, useEffect, useState } from "react";
import { useExitPresence } from "@/hooks/use-exit-presence";
import { useIsClient } from "@/hooks/use-is-client";
import { playUiSoftSound } from "@/lib/ui-soft-sound";

export type DraftSessionInfo = {
  pending: boolean;
  itemCount: number;
};

/**
 * Modal draft session: keep form mounted while minimized only if dirty
 * (`itemCount > 0`). Clean close / Escape / backdrop ends the session — no
 * pending chip or Continuar state. Discard always ends session; parent resets fields.
 *
 * Pass `sessionActive` + `onSessionActiveChange` (e.g. from Zustand) so the
 * session survives route/module unmounts.
 */
export function useDraftSession({
  open: openProp,
  onOpenChange,
  itemCount = 0,
  onDraftChange,
  exitMs = 200,
  sessionActive: sessionActiveProp,
  onSessionActiveChange,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Dirty score — pending UI only when > 0. */
  itemCount?: number;
  onDraftChange?: (draft: DraftSessionInfo) => void;
  exitMs?: number;
  sessionActive?: boolean;
  onSessionActiveChange?: (active: boolean) => void;
}) {
  const isClient = useIsClient();
  const [sessionActiveInternal, setSessionActiveInternal] = useState(false);
  const [openInternal, setOpenInternal] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? Boolean(openProp) : openInternal;
  const controlledSession = sessionActiveProp !== undefined;
  const sessionActive = controlledSession
    ? Boolean(sessionActiveProp)
    : sessionActiveInternal;
  const dirty = itemCount > 0;

  const setSessionActive = useCallback(
    (active: boolean) => {
      if (controlledSession) onSessionActiveChange?.(active);
      else setSessionActiveInternal(active);
    },
    [controlledSession, onSessionActiveChange],
  );

  const setOpen = useCallback(
    (v: boolean) => {
      if (v) {
        setSessionActive(true);
        if (controlled) onOpenChange?.(true);
        else setOpenInternal(true);
        return;
      }
      // Close: keep session only if there are unsaved changes.
      if (!dirty) setSessionActive(false);
      if (controlled) onOpenChange?.(false);
      else setOpenInternal(false);
    },
    [controlled, onOpenChange, dirty, setSessionActive],
  );

  // Controlled parent may open without going through setOpen.
  if (open && !sessionActive) {
    setSessionActive(true);
  }

  const draftPending = sessionActive && dirty;

  useEffect(() => {
    onDraftChange?.({ pending: draftPending, itemCount });
    // Do not clear pending on unmount — draft may live in a store across routes.
  }, [draftPending, itemCount, onDraftChange]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const minimize = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const endSession = useCallback(() => {
    setSessionActive(false);
    if (controlled) onOpenChange?.(false);
    else setOpenInternal(false);
  }, [controlled, onOpenChange, setSessionActive]);

  /** Draft Descartar — trash crumple, then end (suppresses form-close whoosh). */
  const discardSession = useCallback(() => {
    playUiSoftSound("discard");
    endSession();
  }, [endSession]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        minimize();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, minimize]);

  const { present, exiting, animKey } = useExitPresence(open, exitMs, {
    sound: "form",
  });
  const showShell = isClient && (sessionActive || present);
  const showChip = isClient && draftPending && !open;

  return {
    open,
    setOpen,
    sessionActive,
    minimize,
    endSession,
    discardSession,
    showShell,
    showChip,
    present,
    exiting,
    animKey,
  };
}
