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
 * Cache-bust so local/dev never sticks on old option-a/b sketches.
 * Bump when Approved SVG paths or fit CSS change.
 */
const ROCHI_SVG_REV = "approved-v2";

/** Canonical Approved medialuna assets — NOT option-a / option-b. */
const ROCHI_APPROVED_SRC: Record<RochiAvatarState, string> = {
  idle: `/brand/rochi-approved.svg?v=${ROCHI_SVG_REV}`,
  thinking: `/brand/rochi-approved-thinking.svg?v=${ROCHI_SVG_REV}`,
  talking: `/brand/rochi-approved-talking.svg?v=${ROCHI_SVG_REV}`,
};

/**
 * FAB/chat avatar loads Approved SVG files from `/public/brand/`.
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
    // eslint-disable-next-line @next/next/no-img-element -- static brand SVG; states swap src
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
