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
 * Cache-bust so local/dev never sticks on old option-a/b bocetos.
 * Bump when Approved raster changes.
 */
const ROCHI_SVG_REV = "approved-v3";

/**
 * Canonical Approved medialuna — crop from `rochi-concept-approved.jpg`.
 * PNG (not option-a/b vector boceto). Matching `.svg` embeds same raster.
 */
const ROCHI_APPROVED_SRC: Record<RochiAvatarState, string> = {
  idle: `/brand/rochi-approved.png?v=${ROCHI_SVG_REV}`,
  thinking: `/brand/rochi-approved-thinking.png?v=${ROCHI_SVG_REV}`,
  talking: `/brand/rochi-approved-talking.png?v=${ROCHI_SVG_REV}`,
};

/**
 * FAB/chat avatar loads Approved concept raster from `/public/brand/`.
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
