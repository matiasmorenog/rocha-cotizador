/**
 * Soft UI transition sounds (Web Audio — no assets / deps).
 * Quiet whooshes + ticks for forms, panels, and micro overlays.
 * Best-effort: browsers may block until a user gesture unlocks AudioContext.
 * Mute preference: localStorage `rocha-ui-soft-sound` = `off` | unset/on.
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

/** Soft UI must stay well under the admin notification chime (~0.65). */
const PEAK = {
  form: 0.045,
  panel: 0.038,
  micro: 0.028,
} as const;

/** Avoid click-spam when several overlays flip in the same gesture. */
const MIN_GAP_MS = 45;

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

function tone(
  ctx: AudioContext,
  {
    freq,
    at,
    dur,
    peak,
    type = "sine",
  }: {
    freq: number;
    at: number;
    dur: number;
    peak: number;
    type?: OscillatorType;
  },
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.012, dur * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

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
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  const f0 = open ? 420 : 520;
  const f1 = open ? 880 : 280;
  filter.frequency.setValueAtTime(f0, at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, f1), at + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + dur * 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(at);
  src.stop(at + dur + 0.02);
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
      // Soft tick — short high sine, slightly lower on close.
      tone(ctx, {
        freq: open ? 920 : 720,
        at: t0,
        dur: 0.045,
        peak,
        type: "triangle",
      });
      return;
    }

    // Form / panel: quiet bandpass whoosh + faint tonal bed.
    softNoiseWhoosh(ctx, {
      at: t0,
      dur: kind === "form" ? 0.16 : 0.14,
      peak: peak * 0.85,
      open,
    });
    tone(ctx, {
      freq: open ? (kind === "form" ? 520 : 460) : kind === "form" ? 360 : 320,
      at: t0 + 0.01,
      dur: kind === "form" ? 0.12 : 0.1,
      peak: peak * 0.55,
    });
  } catch {
    // ignore autoplay / unsupported
  }
}
