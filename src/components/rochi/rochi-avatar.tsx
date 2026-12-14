"use client";

import { cn } from "@/lib/utils";

export type RochiAvatarState = "idle" | "thinking" | "talking";

type RochiAvatarProps = {
  state?: RochiAvatarState;
  size?: number;
  className?: string;
  title?: string;
};

/**
 * Cache-bust so local/dev never sticks on stale Approved rasters.
 * Bump when idle/thinking/talking PNGs change.
 */
const ROCHI_ASSET_REV = "approved-v7";

/**
 * Approved PNGs ship on a padded canvas so thinking/talking badges sit outside
 * the pastry. Layout still sizes the *art* box (pre-pad medialuna) to `size`,
 * and lets badges overflow the slot (`overflow: visible`).
 */
const ROCHI_ART_W = 400;
const ROCHI_ART_H = 360;
const ROCHI_CANVAS_W = 508;
const ROCHI_CANVAS_H = 488;
const ROCHI_PAD_LEFT = 12;
const ROCHI_PAD_TOP = 128;

/** Live Approved medialuna PNGs only — thinking/talking bake large state markers. */
const ROCHI_APPROVED_SRC: Record<RochiAvatarState, string> = {
  idle: `/brand/rochi-approved.png?v=${ROCHI_ASSET_REV}`,
  thinking: `/brand/rochi-approved-thinking.png?v=${ROCHI_ASSET_REV}`,
  talking: `/brand/rochi-approved-talking.png?v=${ROCHI_ASSET_REV}`,
};

/**
 * FAB/chat avatar loads Approved rasters from `/public/brand/`.
 * Slot = visual weight of the croissant; badges may paint outside.
 */
export function RochiAvatar({
  state = "idle",
  size = 40,
  className,
  title = "Rochi",
}: RochiAvatarProps) {
  const src = ROCHI_APPROVED_SRC[state];
  const scale = size / ROCHI_ART_W;
  const imgW = ROCHI_CANVAS_W * scale;
  const imgH = ROCHI_CANVAS_H * scale;
  const artH = ROCHI_ART_H * scale;
  const offsetX = -ROCHI_PAD_LEFT * scale;
  const offsetY = -ROCHI_PAD_TOP * scale + (size - artH) / 2;

  return (
    <span
      className={cn("rochi-avatar-slot", className)}
      style={{ width: size, height: size }}
      title={title}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static Approved PNG; states swap src */}
      <img
        src={src}
        width={ROCHI_CANVAS_W}
        height={ROCHI_CANVAS_H}
        alt={title}
        draggable={false}
        className={cn(
          "rochi-avatar",
          state === "idle" && "rochi-avatar--idle",
          state === "thinking" && "rochi-avatar--thinking",
          state === "talking" && "rochi-avatar--talking",
        )}
        style={{
          width: imgW,
          height: imgH,
          left: offsetX,
          top: offsetY,
        }}
      />
    </span>
  );
}
