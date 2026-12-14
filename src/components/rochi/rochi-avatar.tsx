"use client";

import { cn } from "@/lib/utils";

export type RochiAvatarState = "idle" | "thinking" | "talking";

type RochiAvatarProps = {
  state?: RochiAvatarState;
  size?: number;
  className?: string;
  title?: string;
};

/** Approved JPG palette (hero sample). */
const BODY = "#c87020";
const FACE = "#f8b860";
const RIDGE = "#f8b860";
const STROKE = "#3c240c";
const FEATURE = "#2a1c12";
const ACCENT = "#b74723";

/**
 * Option A — 3/4 Approved trace (in-app default).
 * Asymmetric croissant: left lobes longer, right foreshortened.
 * Soft pastry face patch ON dough. See also `public/brand/rochi-option-b.svg`.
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
      viewBox="0 0 210 170"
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

      <g
        stroke={STROKE}
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M22 128 C6 108 10 78 32 66 C40 78 44 100 46 118 C40 134 28 138 22 128 Z"
          fill={BODY}
        />
        <path
          d="M32 66 C44 42 62 28 86 26 C84 56 82 96 88 132 C72 144 52 140 46 118 C44 100 40 78 32 66 Z"
          fill={BODY}
        />
        <path
          d="M86 26 C98 14 124 16 138 30 C144 58 142 100 134 134 C122 148 98 148 88 132 C82 96 84 56 86 26 Z"
          fill={BODY}
        />
        <path
          d="M138 30 C154 34 168 48 176 68 C170 86 166 108 162 124 C154 138 142 140 134 134 C142 100 144 58 138 30 Z"
          fill={BODY}
        />
        <path
          d="M176 68 C192 78 196 100 186 118 C178 130 168 128 162 124 C166 108 170 86 176 68 Z"
          fill={BODY}
        />
      </g>

      <g fill="none" stroke={RIDGE} strokeLinecap="round">
        <path d="M36 82 C48 68 58 62 70 68" strokeWidth="3.2" />
        <path d="M34 100 C48 86 60 80 72 88" strokeWidth="2.8" />
        <path d="M34 116 C48 104 58 100 70 108" strokeWidth="2.4" />
        <path d="M152 78 C160 70 168 72 176 82" strokeWidth="2.6" />
        <path d="M150 98 C158 90 166 92 174 102" strokeWidth="2.2" />
      </g>

      {/* Soft pastry face — organic soft-M top, no panel stroke */}
      <path
        d="M92 62
           C96 52 108 48 116 52
           C124 48 134 52 138 62
           C144 78 142 108 136 124
           C128 136 104 136 96 124
           C90 108 88 78 92 62 Z"
        fill={FACE}
      />

      <g className="rochi-avatar__eyes">
        <ellipse
          className="rochi-avatar__eye"
          cx="106"
          cy="88"
          rx={talking ? 2.2 : 4.2}
          ry={talking ? 2.2 : 6.6}
          fill={FEATURE}
        />
        <ellipse
          className="rochi-avatar__eye"
          cx="126"
          cy="86"
          rx={talking ? 2.1 : 4.0}
          ry={talking ? 2.1 : 6.4}
          fill={FEATURE}
        />
      </g>

      {talking ? (
        <ellipse cx="118" cy="108" rx="3.8" ry="3.2" fill={FEATURE} />
      ) : (
        <path
          d="M110 106c2.2 2.6 14 2.8 16.2 0.2"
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
            cx="142"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="154"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="166"
            cy="8"
            r="2.3"
          />
        </g>
      ) : null}

      {talking ? (
        <g className="rochi-avatar__bubble">
          <rect x="168" y="4" width="28" height="16" rx="5" fill={ACCENT} />
          <path d="M178 20 L184 28 L190 20 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
