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
const ROCHI_ASSET_REV = "approved-v6";

/** Live Approved medialuna PNGs only — thinking/talking bake large state markers. */
const ROCHI_APPROVED_SRC: Record<RochiAvatarState, string> = {
  idle: `/brand/rochi-approved.png?v=${ROCHI_ASSET_REV}`,
  thinking: `/brand/rochi-approved-thinking.png?v=${ROCHI_ASSET_REV}`,
  talking: `/brand/rochi-approved-talking.png?v=${ROCHI_ASSET_REV}`,
};

/**
 * FAB/chat avatar loads Approved rasters from `/public/brand/`.
 * Fit/shadow live in `.rochi-avatar` CSS — never CSS background (no tile/clip).
 */
export function RochiAvatar({
  state = "idle",
  size = 40,
  className,
  title = "Rochi",
}: RochiAvatarProps) {
  const src = ROCHI_APPROVED_SRC[state];

  return (
    // eslint-disable-next-line @next/next/no-img-element -- static Approved PNG; states swap src
    <img
      src={src}
      width={size}
      height={size}
      alt={title}
      draggable={false}
      className={cn(
        "rochi-avatar",
        state === "idle" && "rochi-avatar--idle",
        state === "thinking" && "rochi-avatar--thinking",
        state === "talking" && "rochi-avatar--talking",
        className,
      )}
      style={{ width: size, height: size }}
    />
  );
}
