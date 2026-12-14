"use client";

import { Volume2, VolumeX } from "lucide-react";
import { usePathname } from "next/navigation";
import { FOCUS_BRAND_OUTLINE } from "@/lib/focus-styles";
import { shouldApplyAdminTheme } from "@/lib/admin-theme";
import {
  toggleUiSoftSoundEnabled,
  useUiSoftSoundEnabled,
} from "@/lib/ui-soft-sound-store";
import { cn } from "@/lib/utils";

/** Mute/unmute soft UI sounds — sits beside dark-mode toggle. */
export function UiSoftSoundToggle({ className }: { className?: string }) {
  const pathname = usePathname();
  const enabled = useUiSoftSoundEnabled();

  // Same chrome as AdminThemeToggle (staff header only).
  if (!shouldApplyAdminTheme(pathname, true)) return null;

  return (
    <button
      type="button"
      onClick={() => toggleUiSoftSoundEnabled()}
      aria-label={enabled ? "Desactivar sonidos de interfaz" : "Activar sonidos de interfaz"}
      aria-pressed={!enabled}
      title={enabled ? "Sonidos UI: activos" : "Sonidos UI: silenciados"}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800",
        FOCUS_BRAND_OUTLINE,
        className,
      )}
    >
      {enabled ? (
        <Volume2 className="h-4 w-4" aria-hidden />
      ) : (
        <VolumeX className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}
