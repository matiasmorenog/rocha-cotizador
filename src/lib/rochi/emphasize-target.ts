/**
 * Client-side temporary emphasize for Rochi deep navigation targets.
 * Looks up `[data-rochi-target="…"]`, scrolls clear of the chat panel, pulse+shake.
 */

export const ROCHI_EMPHASIZE_CLASS = "rochi-target-emphasize";
export const ROCHI_PENDING_HIGHLIGHT_KEY = "rochi-pending-highlight";

const EMPHASIZE_MS = 2800;
const RETRY_MS = 100;
const MAX_ATTEMPTS = 40;
/** Extra gap above the fixed Rochi chat panel when scrolling a target into view. */
const PANEL_CLEARANCE_PX = 24;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function findTarget(target: string): HTMLElement | null {
  if (typeof document === "undefined") return null;
  try {
    return document.querySelector(
      `[data-rochi-target="${CSS.escape(target)}"]`,
    );
  } catch {
    return document.querySelector(`[data-rochi-target="${target}"]`);
  }
}

function chatPanelRect(): DOMRect | null {
  const panel = document.querySelector(".rochi-chat-panel");
  if (!(panel instanceof HTMLElement)) return null;
  // Closed panel is unmounted — no obstruction.
  return panel.getBoundingClientRect();
}

/**
 * Scroll so the target sits in view and is not covered by the fixed chat panel.
 */
function scrollTargetClearOfPanel(el: HTMLElement): void {
  const panel = chatPanelRect();
  const topChrome = 72;
  const bottomClear = panel
    ? Math.ceil(window.innerHeight - panel.top + PANEL_CLEARANCE_PX)
    : 24;

  el.style.scrollMarginTop = `${topChrome}px`;
  el.style.scrollMarginBottom = `${bottomClear}px`;

  const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
  el.scrollIntoView({ behavior, block: "nearest", inline: "nearest" });

  // After layout/scroll settle, nudge if still intersecting the panel vertically.
  const nudge = () => {
    const rect = el.getBoundingClientRect();
    const p = chatPanelRect();
    if (!p) return;
    // Only nudge when target overlaps the panel's vertical band (bottom of viewport).
    if (rect.bottom > p.top - PANEL_CLEARANCE_PX) {
      const delta = rect.bottom - p.top + PANEL_CLEARANCE_PX;
      window.scrollBy({ top: delta, behavior });
    }
  };

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      nudge();
      window.setTimeout(nudge, prefersReducedMotion() ? 0 : 380);
    });
  });
}

function applyEmphasize(el: HTMLElement): void {
  scrollTargetClearOfPanel(el);

  const focusable = el.querySelector<HTMLElement>(
    "input, button, select, textarea, [tabindex]:not([tabindex='-1'])",
  );
  queueMicrotask(() => focusable?.focus({ preventScroll: true }));

  if (prefersReducedMotion()) {
    el.classList.add(ROCHI_EMPHASIZE_CLASS);
    window.setTimeout(() => {
      el.classList.remove(ROCHI_EMPHASIZE_CLASS);
    }, 1200);
    return;
  }

  el.classList.remove(ROCHI_EMPHASIZE_CLASS);
  // Force reflow so replaying the same class restarts the animation.
  void el.offsetWidth;
  el.classList.add(ROCHI_EMPHASIZE_CLASS);

  const clear = () => el.classList.remove(ROCHI_EMPHASIZE_CLASS);
  const onEnd = (e: AnimationEvent) => {
    if (e.target !== el) return;
    el.removeEventListener("animationend", onEnd);
    clear();
  };
  el.addEventListener("animationend", onEnd);
  window.setTimeout(clear, EMPHASIZE_MS);
}

/**
 * Try to emphasize now; if the node is not mounted yet (route/tab paint),
 * persist and retry briefly.
 */
export function emphasizeRochiTarget(
  target: string,
  attemptsLeft = MAX_ATTEMPTS,
): boolean {
  if (!target || typeof window === "undefined") return false;

  const el = findTarget(target);
  if (el) {
    try {
      sessionStorage.removeItem(ROCHI_PENDING_HIGHLIGHT_KEY);
    } catch {
      /* private mode */
    }
    // Wait one frame so tab/Suspense content can finish layout.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => applyEmphasize(el));
    });
    return true;
  }

  if (attemptsLeft <= 0) {
    try {
      sessionStorage.removeItem(ROCHI_PENDING_HIGHLIGHT_KEY);
    } catch {
      /* private mode */
    }
    return false;
  }

  try {
    sessionStorage.setItem(ROCHI_PENDING_HIGHLIGHT_KEY, target);
  } catch {
    /* private mode */
  }

  window.setTimeout(() => {
    emphasizeRochiTarget(target, attemptsLeft - 1);
  }, RETRY_MS);
  return false;
}

/** Schedule highlight after a navigation (stores pending + starts retries). */
export function scheduleRochiHighlight(target: string | null | undefined): void {
  if (!target) return;
  emphasizeRochiTarget(target);
}

/** Flush a pending highlight after pathname/search changes (admin host). */
export function flushPendingRochiHighlight(): void {
  if (typeof window === "undefined") return;
  let pending: string | null = null;
  try {
    pending = sessionStorage.getItem(ROCHI_PENDING_HIGHLIGHT_KEY);
  } catch {
    return;
  }
  if (pending) emphasizeRochiTarget(pending);
}
