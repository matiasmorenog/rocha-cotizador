/**
 * Soft UI transition sounds (Web Audio — no assets / deps).
 *
 * ## Trigger map (exact)
 *
 * Three kinds, each with open + close:
 *
 * | Kind    | Character                         | Fires when… |
 * |---------|-----------------------------------|-------------|
 * | `form`  | Longer airy whoosh (noise sweep)  | Draft modals open/close; inline create/edit forms (usuarios, clientes, pagos); remito edit chrome |
 * | `panel` | Softer/shorter whoosh             | Mobile drawers; Excel sync panel; remito weigh panel; quote unit panels; config/cotizaciones route tab exit→enter |
 * | `micro` | Soft tick (“plin” / click)        | Selects, date pickers, column/KPI pickers, product/customer float lists, draft chip, Switch toggles, import feedback |
 *
 * Wired via `useExitPresence(..., { sound })` on closed→open / open→exiting
 * (skips first mount). Config + cotizaciones also call `playUiSoftSound("panel", …)`
 * on navigate. Mute: header speaker beside dark mode → `localStorage`
 * `rocha-ui-soft-sound=off`. Silent if reduced-motion or AudioContext locked.
 *
 * Best-effort: browsers may block until a user gesture unlocks AudioContext.
 */

export type UiSoftSoundKind = "form" | "panel" | "micro";

type SoftDirection = "open" | "close";

export const UI_SOFT_SOUND_STORAGE_KEY = "rocha-ui-soft-sound";
export const UI_SOFT_SOUND_EVENT = "rocha-ui-soft-sound-change";

let audioCtx: AudioContext | null = null;
let unlockBound = false;
let lastPlayAt = 0;

/** true = sounds on (default). */
export function readUiSoftSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(UI_SOFT_SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function persistUiSoftSoundEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(UI_SOFT_SOUND_STORAGE_KEY);
    else localStorage.setItem(UI_SOFT_SOUND_STORAGE_KEY, "off");
  } catch {
    // storage blocked — preference stays in-memory for this tab only via event.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UI_SOFT_SOUND_EVENT));
  }
}

export function toggleUiSoftSoundEnabled(): boolean {
  const next = !readUiSoftSoundEnabled();
  persistUiSoftSoundEnabled(next);
  return next;
}

/**
 * Peaks still under admin notification chime (~0.65), but clearly audible
 * at typical Mac volume (previous ~0.03–0.045 read as “silent”).
 */
const PEAK = {
  form: 0.2,
  panel: 0.16,
  micro: 0.1,
} as const;

/** Avoid click-spam when several overlays flip in the same gesture. */
const MIN_GAP_MS = 55;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  return audioCtx;
}

/** Unlock AudioContext on first user gesture (best-effort). */
export function unlockUiSoftSound(): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  } catch {
    // ignore
  }
}

/** Bind once: pointer / key unlocks soft UI + keeps context alive. */
export function bindUiSoftSoundUnlock(): () => void {
  if (typeof window === "undefined" || unlockBound) {
    return () => undefined;
  }
  unlockBound = true;
  const unlock = () => unlockUiSoftSound();
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    unlockBound = false;
  };
}

/** Micro tick only — short triangle; not used on form/panel (that was the “plin”). */
function microTick(
  ctx: AudioContext,
  {
    freq,
    at,
    peak,
  }: {
    freq: number;
    at: number;
    peak: number;
  },
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.07);
}

/**
 * Airy whoosh: filtered noise + long fade. No tonal plink bed.
 * Open = rising sweep; close = falling.
 */
function softNoiseWhoosh(
  ctx: AudioContext,
  {
    at,
    dur,
    peak,
    open,
  }: {
    at: number;
    dur: number;
    peak: number;
    open: boolean;
  },
): void {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Slight pink-ish tilt + smooth window so the body isn't a click.
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    const env = Math.sin((Math.PI * i) / Math.max(1, length - 1));
    data[i] = last * 4.5 * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.55;
  const f0 = open ? 280 : 720;
  const f1 = open ? 1400 : 180;
  band.frequency.setValueAtTime(f0, at);
  band.frequency.exponentialRampToValueAtTime(Math.max(90, f1), at + dur);

  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.Q.value = 0.7;
  low.frequency.setValueAtTime(open ? 1600 : 2200, at);
  low.frequency.exponentialRampToValueAtTime(open ? 3200 : 900, at + dur);

  const gain = ctx.createGain();
  const attack = dur * 0.28;
  const releaseStart = dur * 0.42;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + releaseStart);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

  src.connect(band);
  band.connect(low);
  low.connect(gain);
  gain.connect(ctx.destination);
  src.start(at);
  src.stop(at + dur + 0.03);
}

/**
 * Play a soft open/close cue. Silent when muted, reduced-motion, locked
 * autoplay, or another soft cue just fired.
 */
export function playUiSoftSound(
  kind: UiSoftSoundKind,
  direction: SoftDirection,
): void {
  try {
    if (!readUiSoftSoundEnabled()) return;
    if (prefersReducedMotion()) return;
    const nowMs = Date.now();
    if (nowMs - lastPlayAt < MIN_GAP_MS) return;

    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
      return;
    }

    lastPlayAt = nowMs;
    const t0 = ctx.currentTime;
    const peak = PEAK[kind];
    const open = direction === "open";

    if (kind === "micro") {
      microTick(ctx, {
        freq: open ? 880 : 640,
        at: t0,
        peak,
      });
      return;
    }

    // Form / panel: noise whoosh only (no sine bed → was reading as “plin”).
    softNoiseWhoosh(ctx, {
      at: t0,
      dur: kind === "form" ? 0.34 : 0.28,
      peak,
      open,
    });
  } catch {
    // ignore autoplay / unsupported
  }
}
