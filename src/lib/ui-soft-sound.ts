/**
 * Soft UI transition sounds (Web Audio — no assets / deps).
 *
 * ## Trigger map (exact)
 *
 * | Kind      | Character                                      | Fires when… |
 * |-----------|------------------------------------------------|-------------|
 * | `form`    | Whoosh — **open ≠ close** (rise/swell vs fall) | Draft modals; inline create/edit forms (usuarios, clientes, pagos); remito edit chrome. Close skipped when discard plays. |
 * | `panel`   | Softer whoosh — open ≠ close                   | Mobile drawers (admin + customer); **Rochi chat** open/close |
 * | `discard` | Trash crumple/drop (≠ form close)              | Botón **Descartar** on draft modals (cotización / producto / cliente / stock) |
 * | `cash`    | Soft cha-ching / register                      | Confirmar cotización OK (`Confirmar y ver remito` / `Confirmar y crear nuevo`) |
 * | `micro`   | Soft tick                                      | Selects, date pickers, column/KPI pickers, product/customer float lists, draft chip, Switch, import feedback; **Rochi** send (`open`) / receive (`close`) |
 *
 * No whoosh on: config tabs, Excel expand, cotizaciones list↔nueva, quote unit
 * toggles, remito weigh panel.
 *
 * Wired via `useExitPresence(..., { sound })` on closed→open / open→exiting
 * (skips first mount), plus explicit discard/cash calls. Mute: header speaker
 * beside dark mode → `localStorage` `rocha-ui-soft-sound=off`. Silent if
 * reduced-motion or AudioContext locked.
 *
 * Best-effort: browsers may block until a user gesture unlocks AudioContext.
 */

export type UiSoftSoundKind = "form" | "panel" | "micro" | "discard" | "cash";

type SoftDirection = "open" | "close";

export const UI_SOFT_SOUND_STORAGE_KEY = "rocha-ui-soft-sound";
export const UI_SOFT_SOUND_EVENT = "rocha-ui-soft-sound-change";

let audioCtx: AudioContext | null = null;
let unlockBound = false;
let lastPlayAt = 0;
/** After discard, skip the following form-close whoosh (same gesture). */
let skipFormCloseUntil = 0;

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
 * at typical Mac volume.
 */
const PEAK = {
  form: 0.2,
  panel: 0.16,
  micro: 0.1,
  discard: 0.18,
  cash: 0.22,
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
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.01, dur * 0.15));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

/** Micro tick only — short triangle. */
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
  tone(ctx, { freq, at, dur: 0.055, peak, type: "triangle" });
}

/**
 * Trash crumple/drop — bursty noise fall + soft thud. Not a whoosh.
 */
function discardCrumple(ctx: AudioContext, at: number, peak: number): void {
  const sampleRate = ctx.sampleRate;
  const dur = 0.22;
  const length = Math.max(1, Math.floor(sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.035 * white) / 1.035;
    const t = i / length;
    // Crumple: irregular amplitude, dies quickly.
    const flutter = 0.55 + 0.45 * Math.sin(t * 40 + white * 2);
    const env = Math.pow(1 - t, 1.6) * flutter;
    data[i] = last * 5.5 * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.2;
  band.frequency.setValueAtTime(900, at);
  band.frequency.exponentialRampToValueAtTime(140, at + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

  src.connect(band);
  band.connect(gain);
  gain.connect(ctx.destination);
  src.start(at);
  src.stop(at + dur + 0.02);

  // Soft paper drop thud.
  tone(ctx, {
    freq: 95,
    at: at + 0.04,
    dur: 0.12,
    peak: peak * 0.45,
    type: "sine",
  });
}

/**
 * Soft cha-ching — two bright notes + tiny metallic shimmer (register).
 */
function cashChing(ctx: AudioContext, at: number, peak: number): void {
  tone(ctx, {
    freq: 1318, // E6
    at,
    dur: 0.09,
    peak: peak * 0.85,
    type: "triangle",
  });
  tone(ctx, {
    freq: 1760, // A6
    at: at + 0.07,
    dur: 0.16,
    peak,
    type: "triangle",
  });
  // Soft high shimmer (not harsh).
  tone(ctx, {
    freq: 2637,
    at: at + 0.09,
    dur: 0.1,
    peak: peak * 0.22,
    type: "sine",
  });
}

/**
 * Airy whoosh: filtered noise. Open = rise/swell; close = fall/reverse.
 * Form is longer/wider; panel (drawer) is slightly shorter but still open≠close.
 */
function softNoiseWhoosh(
  ctx: AudioContext,
  {
    at,
    dur,
    peak,
    open,
    kind,
  }: {
    at: number;
    dur: number;
    peak: number;
    open: boolean;
    kind: "form" | "panel";
  },
): void {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    const t = i / Math.max(1, length - 1);
    const env = open
      ? Math.sin((Math.PI * t) / 2)
      : Math.cos((Math.PI * t) / 2);
    data[i] = last * 4.5 * Math.max(0.0001, env);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = kind === "form" ? 0.5 : 0.65;

  const formOpen = { f0: 220, f1: 1600, lp0: 1200, lp1: 3600 };
  const formClose = { f0: 1600, f1: 160, lp0: 3600, lp1: 700 };
  const panelOpen = { f0: 260, f1: 1200, lp0: 1400, lp1: 2800 };
  const panelClose = { f0: 1200, f1: 180, lp0: 2800, lp1: 800 };
  const sweep =
    kind === "form"
      ? open
        ? formOpen
        : formClose
      : open
        ? panelOpen
        : panelClose;

  band.frequency.setValueAtTime(sweep.f0, at);
  band.frequency.exponentialRampToValueAtTime(
    Math.max(90, sweep.f1),
    at + dur,
  );

  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.Q.value = 0.7;
  low.frequency.setValueAtTime(sweep.lp0, at);
  low.frequency.exponentialRampToValueAtTime(
    Math.max(200, sweep.lp1),
    at + dur,
  );

  const gain = ctx.createGain();
  if (open) {
    const attack = dur * 0.38;
    const hold = dur * 0.55;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.setValueAtTime(peak, at + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  } else {
    const drop = dur * 0.22;
    gain.gain.setValueAtTime(peak, at);
    gain.gain.setValueAtTime(peak * 0.85, at + drop);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  }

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
 *
 * `discard` / `cash` ignore direction (one-shot).
 */
export function playUiSoftSound(
  kind: UiSoftSoundKind,
  direction: SoftDirection = "open",
): void {
  try {
    if (!readUiSoftSoundEnabled()) return;
    if (prefersReducedMotion()) return;

    if (kind === "form" && direction === "close" && Date.now() < skipFormCloseUntil) {
      return;
    }

    const nowMs = Date.now();
    if (nowMs - lastPlayAt < MIN_GAP_MS && kind !== "discard" && kind !== "cash") {
      return;
    }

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

    if (kind === "discard") {
      skipFormCloseUntil = Date.now() + 450;
      discardCrumple(ctx, t0, peak);
      return;
    }

    if (kind === "cash") {
      cashChing(ctx, t0, peak);
      return;
    }

    softNoiseWhoosh(ctx, {
      at: t0,
      dur: kind === "form" ? (open ? 0.36 : 0.3) : open ? 0.28 : 0.24,
      peak,
      open,
      kind,
    });
  } catch {
    // ignore autoplay / unsupported
  }
}
