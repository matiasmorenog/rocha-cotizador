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
 * Palette sampled from Approved hero JPG
 * (`media/rochi/rochi-concept-approved.jpg`).
 */
const BODY = "#cc7420";
const FACE = "#fcbc60";
const RIDGE = "#fcbc60";
const STROKE = "#3c240c";
const FEATURE = "#2a1c12";
const ACCENT = "#b74723";

/**
 * Faithful Approved medialuna — 3/4 plump crescent, soft-M face on dough.
 * Transparent silhouette (no FAB disk behind).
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
      viewBox="0 0 200 168"
      role="img"
      aria-label={title}
      className={cn(
        "rochi-avatar",
        state === "idle" && "rochi-avatar--idle",
        state === "thinking" && "rochi-avatar--thinking",
        state === "talking" && "rochi-avatar--talking",
        className,
      )}
      style={{ filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.22))" }}
    >
      <title>{title}</title>

      {/* —— 5 toasted lobes, 3/4: left fuller, right foreshortened —— */}
      <g
        stroke={STROKE}
        strokeWidth="2.45"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* left tip */}
        <path
          d="M20 126
             C6 104 12 74 36 60
             C44 74 48 98 50 118
             C44 134 28 138 20 126 Z"
          fill={BODY}
        />
        {/* mid-left */}
        <path
          d="M36 60
             C50 36 70 22 94 22
             C92 52 90 96 96 132
             C80 146 58 140 50 118
             C48 98 44 74 36 60 Z"
          fill={BODY}
        />
        {/* center (dominant) */}
        <path
          d="M94 22
             C108 10 132 12 146 28
             C154 56 152 100 144 136
             C132 150 108 150 96 132
             C90 96 92 52 94 22 Z"
          fill={BODY}
        />
        {/* mid-right (shorter) */}
        <path
          d="M146 28
             C162 34 176 50 182 72
             C176 92 170 114 164 128
             C156 142 148 144 144 136
             C152 100 154 56 146 28 Z"
          fill={BODY}
        />
        {/* right tip */}
        <path
          d="M182 72
             C196 84 198 108 186 124
             C178 134 168 132 164 128
             C170 114 176 92 182 72 Z"
          fill={BODY}
        />
      </g>

      {/* cream ridge seams on near (left) horns */}
      <g fill="none" stroke={RIDGE} strokeLinecap="round">
        <path d="M38 78 C52 64 62 58 76 66" strokeWidth="3.2" />
        <path d="M36 98 C52 84 64 78 78 88" strokeWidth="2.8" />
        <path d="M36 116 C52 104 62 100 76 110" strokeWidth="2.4" />
        <path d="M158 78 C168 68 176 70 184 82" strokeWidth="2.6" />
        <path d="M156 98 C166 88 174 90 182 102" strokeWidth="2.2" />
      </g>

      {/* Soft-M cream face ON central dough (no screen stroke) */}
      <path
        d="M98 56
           C104 44 116 40 126 46
           C134 40 146 46 150 58
           C156 76 154 112 146 128
           C138 140 112 140 102 128
           C94 112 92 76 98 56 Z"
        fill={FACE}
      />

      {/* Eyes — vertical ovals (Approved) */}
      <g className="rochi-avatar__eyes">
        <ellipse
          className="rochi-avatar__eye"
          cx="114"
          cy="84"
          rx={talking ? 2.2 : 4.3}
          ry={talking ? 2.2 : 6.8}
          fill={FEATURE}
        />
        <ellipse
          className="rochi-avatar__eye"
          cx="136"
          cy="82"
          rx={talking ? 2.1 : 4.1}
          ry={talking ? 2.1 : 6.6}
          fill={FEATURE}
        />
      </g>

      {talking ? (
        <ellipse cx="126" cy="106" rx="3.9" ry="3.3" fill={FEATURE} />
      ) : (
        <path
          d="M118 104c2.4 2.6 14.5 2.8 16.8 0.2"
          fill="none"
          stroke={FEATURE}
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      )}

      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill={FEATURE}>
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--1"
            cx="148"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="160"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="172"
            cy="8"
            r="2.3"
          />
        </g>
      ) : null}

      {talking ? (
        <g className="rochi-avatar__bubble">
          <rect x="168" y="4" width="26" height="15" rx="4.5" fill={ACCENT} />
          <path d="M178 19 L183 27 L188 19 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
