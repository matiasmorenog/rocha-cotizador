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
 * Option B — default medialuna (Matías pick for now).
 * Deeper crescent curl, chunkier center, 3/4 foreshorten right.
 * Alt concepts: `rochi-concept-factura.svg`, `rochi-concept-pan.svg`,
 * `rochi-concept-bollito.svg`.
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
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M18 122 C4 98 12 70 36 60 C44 74 46 96 48 114 C42 130 26 134 18 122 Z"
          fill={BODY}
        />
        <path
          d="M36 60 C50 36 72 22 98 24 C96 54 92 94 96 130 C78 144 56 138 48 114 C46 96 44 74 36 60 Z"
          fill={BODY}
        />
        <path
          d="M98 24 C112 10 140 14 152 32 C160 60 156 102 146 136 C132 150 106 148 96 130 C92 94 96 54 98 24 Z"
          fill={BODY}
        />
        <path
          d="M152 32 C168 38 180 54 184 74 C178 94 172 114 166 128 C158 140 150 140 146 136 C156 102 160 60 152 32 Z"
          fill={BODY}
        />
        <path
          d="M184 74 C198 84 200 106 188 120 C180 130 170 128 166 128 C172 114 178 94 184 74 Z"
          fill={BODY}
        />
      </g>

      <g fill="none" stroke={RIDGE} strokeLinecap="round">
        <path d="M40 78 C54 62 66 56 80 64" strokeWidth="3.6" />
        <path d="M38 96 C54 80 68 74 82 84" strokeWidth="3.1" />
        <path d="M38 112 C54 98 66 94 80 104" strokeWidth="2.6" />
        <path d="M160 76 C170 66 178 68 186 80" strokeWidth="2.8" />
        <path d="M158 96 C168 86 176 88 184 100" strokeWidth="2.4" />
      </g>

      <path
        d="M102 58
           C108 46 122 42 132 48
           C140 42 152 48 156 60
           C162 78 158 112 150 128
           C140 140 114 140 104 128
           C96 112 96 76 102 58 Z"
        fill={FACE}
      />

      <g className="rochi-avatar__eyes">
        <ellipse
          className="rochi-avatar__eye"
          cx="118"
          cy="86"
          rx={talking ? 2.2 : 4.4}
          ry={talking ? 2.2 : 7.0}
          fill={FEATURE}
        />
        <ellipse
          className="rochi-avatar__eye"
          cx="140"
          cy="84"
          rx={talking ? 2.1 : 4.2}
          ry={talking ? 2.1 : 6.8}
          fill={FEATURE}
        />
      </g>

      {talking ? (
        <ellipse cx="130" cy="108" rx="4" ry="3.4" fill={FEATURE} />
      ) : (
        <path
          d="M122 106c2.4 2.8 16 3 18.4 0.2"
          fill="none"
          stroke={FEATURE}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {state === "thinking" ? (
        <g className="rochi-avatar__dots" fill={FEATURE}>
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--1"
            cx="150"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--2"
            cx="162"
            cy="8"
            r="2.3"
          />
          <circle
            className="rochi-avatar__dot rochi-avatar__dot--3"
            cx="174"
            cy="8"
            r="2.3"
          />
        </g>
      ) : null}

      {talking ? (
        <g className="rochi-avatar__bubble">
          <rect x="172" y="4" width="28" height="16" rx="5" fill={ACCENT} />
          <path d="M182 20 L188 28 L194 20 Z" fill={ACCENT} />
        </g>
      ) : null}
    </svg>
  );
}
