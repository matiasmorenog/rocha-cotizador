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
 * Soft crossfade when title/description change (shell stays mounted).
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

  // Skip first paint — only crossfade on subsequent section changes.
  useEffect(() => {
    setAnimate(true);
  }, []);

  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3",
        className,
      )}
    >
      <div className="min-w-0">
        <div
          key={textKey}
          className={cn(
            "w-fit max-w-full",
            animate && "admin-module-chrome-crossfade",
          )}
        >
          <h1 className={titleClassName}>{title}</h1>
          <div
            className="mx-auto mt-1.5 h-[3px] w-[calc(100%+0.75rem)] rounded-sm bg-[var(--brand-primary)]"
            aria-hidden
          />
          {description ? (
            <p className="mt-2.5 text-sm text-neutral-600">{description}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div
          key={textKey}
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
