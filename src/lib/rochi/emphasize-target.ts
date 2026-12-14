/**
 * Client-side temporary emphasize for Rochi deep navigation targets.
 * Looks up `[data-rochi-target="…"]`, scrolls into view, pulse+shake, clears.
 */

export const ROCHI_EMPHASIZE_CLASS = "rochi-target-emphasize";
export const ROCHI_PENDING_HIGHLIGHT_KEY = "rochi-pending-highlight";

const EMPHASIZE_MS = 2200;
const RETRY_MS = 120;
const MAX_ATTEMPTS = 25;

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

function applyEmphasize(el: HTMLElement): void {
  el.scrollIntoView({ behavior: "smooth", block: "center" });

  const focusable = el.querySelector<HTMLElement>(
    "input, button, select, textarea, [tabindex]:not([tabindex='-1'])",
  );
  queueMicrotask(() => focusable?.focus({ preventScroll: true }));

  if (prefersReducedMotion()) {
    el.classList.add(ROCHI_EMPHASIZE_CLASS);
    window.setTimeout(() => {
      el.classList.remove(ROCHI_EMPHASIZE_CLASS);
    }, 800);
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
 * Try to emphasize now; if the node is not mounted yet (route transition),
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
    applyEmphasize(el);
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

/** Flush a pending highlight after pathname changes (admin host). */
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
