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
 * Palette sampled from approved concept JPG
 * (`media/rochi/rochi-concept-approved.jpg`).
 */
const BODY = "#cc7420";
const FACE = "#fcbc60";
const RIDGE = "#fcbc60";
const STROKE = "#3c240c";
const FEATURE = "#2a1c12";
const ACCENT = "#b74723";

/**
 * Trace of approved Rochi medialuna:
 * toasted croissant lobes; soft pastry face patch ON the dough
 * (not a robot screen / full-height cream column); oval eyes; U-smile.
 * Idle / thinking / talking only add overlay — silhouette stays.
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
      viewBox="0 0 200 156"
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

      {/* Left tip */}
      <path
        d="M26 120
           C10 100 12 70 34 56
           C42 68 46 90 48 112
           C42 128 32 132 26 120 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Mid-left */}
      <path
        d="M34 56
           C46 34 62 20 80 18
           C78 46 78 84 82 126
           C70 138 54 134 48 112
           C46 90 42 68 34 56 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Center lobe — toasted crust (gold all the way; face patch layered on) */}
      <path
        d="M80 18
           C90 8 110 8 120 18
           C124 46 124 84 118 126
           C110 138 90 138 82 126
           C76 84 76 46 80 18 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Mid-right */}
      <path
        d="M120 18
           C138 20 154 34 166 56
           C158 68 154 90 152 112
           C146 134 130 138 118 126
           C122 84 122 46 120 18 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Right tip */}
      <path
        d="M166 56
           C188 70 190 100 174 120
           C168 132 158 128 152 112
           C154 90 158 68 166 56 Z"
        fill={BODY}
        stroke={STROKE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Soft pastry face — dough tone on central lobe (no panel stroke) */}
      <path
        d="M78 58
           C84 48 116 48 122 58
           C128 72 128 100 122 118
           C116 130 84 130 78 118
           C72 100 72 72 78 58 Z"
        fill={FACE}
      />

      {/* Cream ridge seams on horns */}
      <path
        d="M38 74 C48 62 56 58 64 64"
        fill="none"
        stroke={RIDGE}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M34 92 C46 80 56 76 66 84"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M32 108 C44 98 54 94 64 102"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M162 74 C152 62 144 58 136 64"
        fill="none"
        stroke={RIDGE}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M166 92 C154 80 144 76 134 84"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M168 108 C156 98 146 94 136 102"
        fill="none"
        stroke={RIDGE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <g className="rochi-avatar__eyes">
        <ellipse
          className="rochi-avatar__eye"
          cx="90"
          cy="82"
          rx={talking ? 2.1 : 4}
          ry={talking ? 2.1 : 6.8}
          fill={FEATURE}
        />
        <ellipse
          className="rochi-avatar__eye"
          cx="110"
          cy="82"
          rx={talking ? 2.1 : 4}
          ry={talking ? 2.1 : 6.8}
          fill={FEATURE}
        />
      </g>

      {talking ? (
        <ellipse cx="100" cy="102" rx="3.8" ry="3.2" fill={FEATURE} />
      ) : (
        <path
          d="M92 100c2 2.4 14 2.4 16 0"
          fill="none"
          stroke={FEATURE}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}

      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill={FEATURE}>
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--1"
            cx="112"
            cy="5"
            r="2.2"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="122"
            cy="5"
            r="2.2"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="132"
            cy="5"
            r="2.2"
          />
        </g>
      ) : null}

      {talking ? (
        <g className="rochi-avatar__bubble">
          <rect x="150" y="2" width="28" height="16" rx="5" fill={ACCENT} />
          <path d="M160 18 L166 26 L172 18 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
