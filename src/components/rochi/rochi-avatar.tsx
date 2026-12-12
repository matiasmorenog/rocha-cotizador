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
 * Palette sampled from approved concept sheet (near-eye pixels ≈ #f8b860).
 * Outer lobes = toasted gold; central face lobe = lighter pastry peach
 * (NOT pale cream — that read as a robot screen).
 */
const BODY = "#cc7818";
const FACE = "#f8b860";
const RIDGE = "#fcd090";
const STROKE = "#3c240c";
const FEATURE = "#2a1c12";
const ACCENT = "#b74723";

/**
 * Trace of approved Rochi concept sheet:
 * five overlapping croissant lobes; face ON lighter central pastry lobe;
 * large vertical oval eyes; simple curved smile; idle/thinking/talking states.
 */
export function RochiAvatar({
  state = "idle",
  size = 40,
  className,
  title = "Rochi",
}: RochiAvatarProps) {
  const talking = state === "talking";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 88"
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

      {/* Left tip — curls down/out */}
      <path
        d="M14 64
           C6 52 10 36 24 30
           C28 40 30 52 30 62
           C26 70 18 70 14 64 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Mid-left lobe — overlaps tip, arcs up */}
      <path
        d="M24 30
           C34 16 44 12 52 14
           C50 30 50 48 52 68
           C46 74 36 72 30 62
           C30 52 28 40 24 30 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* CENTRAL lobe — lighter pastry; face sits ON it */}
      <path
        d="M52 14
           C58 8 70 8 76 14
           C78 30 78 48 76 68
           C70 76 58 76 52 68
           C50 48 50 30 52 14 Z"
        fill={FACE}
        stroke={STROKE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* Mid-right lobe */}
      <path
        d="M76 14
           C84 12 94 16 104 30
           C100 40 98 52 98 62
           C92 72 82 74 76 68
           C78 48 78 30 76 14 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Right tip */}
      <path
        d="M104 30
           C118 36 122 52 114 64
           C110 70 102 70 98 62
           C98 52 100 40 104 30 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* Ridge highlights on outer horns */}
      <path
        d="M20 40 C26 34 30 32 34 36"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18 50 C26 44 32 42 36 46"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 58 C26 54 32 52 36 56"
        fill="none"
        stroke={RIDGE}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M94 36 C98 32 102 34 108 40"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M92 46 C98 42 104 44 110 50"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M92 56 C98 52 104 54 110 58"
        fill="none"
        stroke={RIDGE}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Eyes — large vertical ovals ON pastry */}
      <g className="rochi-avatar__eyes">
        <ellipse
          className="rochi-avatar__eye"
          cx="56"
          cy="40"
          rx={talking ? 1.7 : 3.8}
          ry={talking ? 1.7 : 6.2}
          fill={FEATURE}
        />
        <ellipse
          className="rochi-avatar__eye"
          cx="72"
          cy="40"
          rx={talking ? 1.7 : 3.8}
          ry={talking ? 1.7 : 6.2}
          fill={FEATURE}
        />
      </g>

      {talking ? (
        <ellipse cx="64" cy="55" rx="3.2" ry="2.7" fill={FEATURE} />
      ) : (
        <path
          d="M56 53c2.6 2.8 13.4 2.8 16 0"
          fill="none"
          stroke={FEATURE}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}

      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill={FEATURE}>
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--1"
            cx="56"
            cy="2.5"
            r="1.8"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="64"
            cy="2.5"
            r="1.8"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="72"
            cy="2.5"
            r="1.8"
          />
        </g>
      ) : null}

      {talking ? (
        <g className="rochi-avatar__bubble">
          <rect x="96" y="1" width="18" height="12" rx="3.5" fill={ACCENT} />
          <path d="M102 13 L105 18 L108 13 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
