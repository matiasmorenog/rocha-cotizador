"use client";

import { cn } from "@/lib/utils";

export type RochiAvatarState = "idle" | "thinking" | "talking";

type RochiAvatarProps = {
  state?: RochiAvatarState;
  size?: number;
  className?: string;
  title?: string;
};

const BODY = "#d4893a";
const HIGHLIGHT = "#efc78a";
const STROKE = "#6b4228";
const FACE = "#f6e7c9";
const FEATURE = "#2a1c12";
const ACCENT = "#b74723";

/**
 * Flat geometric medialuna matching approved concept sheet.
 * Five curved segments, cream face panel (flat/integrated),
 * tight dark-dot eyes + tiny smile. Thinking dots above crown;
 * talking = open mouth + accent bubble.
 */
export function RochiAvatar({
  state = "idle",
  size = 40,
  className,
  title = "Rochi",
}: RochiAvatarProps) {
  const mouthOpen = state === "talking";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 80"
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

      {/* Outer medialuna — geometric crescent, tips down */}
      <path
        d="M18 58
           C12 46 16 28 30 20
           C40 12 48 10 55 10
           C62 10 70 12 80 20
           C94 28 98 46 92 58
           C86 68 74 70 66 64
           C60 72 50 72 44 64
           C36 70 24 68 18 58 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      {/* Five segment folds */}
      <path
        d="M36 22 C33 36 33 48 36 62"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M46 14 C45 32 45 48 46 68"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M64 14 C65 32 65 48 64 68"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M74 22 C77 36 77 48 74 62"
        fill="none"
        stroke={STROKE}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.82"
      />

      {/* Highlight sheen */}
      <path
        d="M30 26 C40 16 48 14 55 14 C62 14 70 16 80 26"
        fill="none"
        stroke={HIGHLIGHT}
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/*
        Cream face — wide flat rounded trapezoid in central segment.
        Thin stroke only; sits flush with pastry (not a heavy window).
      */}
      <path
        d="M44 36
           H66
           C69.5 36 71 38.2 71 41
           V49
           C71 53.5 67 55.5 62.5 55.5
           H47.5
           C43 55.5 39 53.5 39 49
           V41
           C39 38.2 40.5 36 44 36 Z"
        fill={FACE}
        stroke={STROKE}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />

      {/* Eyes — small, closer together (sober) */}
      <g className="rochi-avatar__eyes">
        <circle
          className="rochi-avatar__eye"
          cx="49"
          cy="43.5"
          r="1.25"
          fill={FEATURE}
        />
        <circle
          className="rochi-avatar__eye"
          cx="61"
          cy="43.5"
          r="1.25"
          fill={FEATURE}
        />
      </g>

      {mouthOpen ? (
        <ellipse cx="55" cy="50.4" rx="1.85" ry="1.4" fill={FEATURE} />
      ) : (
        <path
          d="M51.5 49.4c0.95 1 5.55 1 6.5 0"
          fill="none"
          stroke={FEATURE}
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      )}

      {/* Thinking: three dark dots above crown (center-right) */}
      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill={FEATURE}>
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--1"
            cx="58"
            cy="5"
            r="1.35"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="64.5"
            cy="5"
            r="1.35"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="71"
            cy="5"
            r="1.35"
          />
        </g>
      ) : null}

      {/* Talking: accent bubble above/right of head */}
      {state === "talking" ? (
        <g className="rochi-avatar__bubble">
          <rect x="74" y="3" width="15" height="10" rx="3" fill={ACCENT} />
          <path d="M78 13 L80.2 16.5 L82.5 13 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
