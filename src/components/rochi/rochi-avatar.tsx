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
 * Flat geometric medialuna mascot — golden brown body, cream face panel,
 * dark dot eyes, minimal smile. No blush / arms. Accent #b74723 for dots.
 */
export function RochiAvatar({
  state = "idle",
  size = 40,
  className,
  title = "Rochi",
}: RochiAvatarProps) {
  const eyeY = state === "thinking" ? 46 : 50;
  const eyeOffsetX = state === "thinking" ? 2 : 0;
  const mouthOpen = state === "talking";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      className={cn(
        "rochi-avatar",
        state === "idle" && "rochi-avatar--idle",
        state === "thinking" && "rochi-avatar--thinking",
        state === "talking" && "rochi-avatar--talking",
        className,
      )}
    >
      <title>{title}</title>
      {/* Croissant / medialuna body */}
      <path
        d="M10 38c2-16 14-28 30-28 10 0 18 5 22 14 2 5 1 12-3 16-6 7-16 10-26 8-12-2-21-6-23-10z"
        fill="#c4783a"
      />
      {/* Layer ridges */}
      <path
        d="M18 34c6-10 16-16 26-14"
        fill="none"
        stroke="#a35f28"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M16 40c8-8 18-12 28-10"
        fill="none"
        stroke="#a35f28"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.4"
      />
      {/* Cream face panel */}
      <ellipse cx="34" cy="40" rx="14" ry="12" fill="#f3e2c4" />
      {/* Soft inner shade */}
      <ellipse
        cx="34"
        cy="42"
        rx="11"
        ry="8"
        fill="#ead4ad"
        opacity="0.35"
      />
      {/* Eyes */}
      <g className="rochi-avatar__eyes">
        <circle
          className="rochi-avatar__eye"
          cx={28 + eyeOffsetX}
          cy={eyeY}
          r="2.1"
          fill="#2a2118"
        />
        <circle
          className="rochi-avatar__eye"
          cx={40 + eyeOffsetX}
          cy={eyeY}
          r="2.1"
          fill="#2a2118"
        />
      </g>
      {/* Mouth */}
      {mouthOpen ? (
        <ellipse cx="34" cy="56" rx="3.2" ry="2.4" fill="#2a2118" />
      ) : (
        <path
          d="M30 55c1.4 2 6.6 2 8 0"
          fill="none"
          stroke="#2a2118"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {/* Thinking dots */}
      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill="#b74723">
          <circle className="rochi-avatar__dot rochi-avatar__dot--1" cx="46" cy="14" r="1.6" />
          <circle className="rochi-avatar__dot rochi-avatar__dot--2" cx="51" cy="10" r="1.8" />
          <circle className="rochi-avatar__dot rochi-avatar__dot--3" cx="56" cy="7" r="2" />
        </g>
      ) : null}
    </svg>
  );
}
