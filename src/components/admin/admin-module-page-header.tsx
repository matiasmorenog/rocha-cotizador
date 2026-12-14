"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { AdminModuleChrome } from "@/lib/admin-module-chrome";
import { cn } from "@/lib/utils";

type Props = AdminModuleChrome & {
  actions?: ReactNode;
  /** Match stock headers (`text-xl`) when needed. */
  titleClassName?: string;
  className?: string;
};

/**
 * Sync module chrome — keep outside Suspense / pending content skeleton.
 * Title → short brand accent underline → description (Nexus-style, Rocha teal).
 * Opacity-only swap when section changes (no lift/elevation).
 */
export function AdminModulePageHeader({
  title,
  description,
  actions,
  titleClassName = "text-2xl font-semibold text-neutral-900",
  className,
}: Props) {
  const textKey = `${title}\0${description ?? ""}`;
  const [animate, setAnimate] = useState(false);

  // Skip first paint — only opacity-fade on subsequent section changes.
  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3",
        className,
      )}
    >
      <div
        key={textKey}
        className={cn(
          "min-w-0",
          animate && "admin-module-chrome-crossfade",
        )}
      >
        {/* Title + underline only — w-fit so green rule matches title text width. */}
        <div className="w-fit max-w-full">
          <h1 className={titleClassName}>{title}</h1>
          <div
            className="mt-1.5 h-[3px] w-full rounded-sm bg-[var(--brand-primary)]"
            aria-hidden
          />
        </div>
        {description ? (
          <p className="mt-2.5 text-sm text-neutral-600">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div
          key={`${textKey}-actions`}
          className={cn(
            "shrink-0",
            animate && "admin-module-chrome-crossfade",
          )}
        >
          {actions}
        </div>
      ) : null}
    </div>
  );
}
