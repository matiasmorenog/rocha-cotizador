"use client";

import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

type RochiUserAvatarProps = {
  size?: number;
  className?: string;
  title?: string;
};

/** Circle + person icon — mirrors assistant slot size in chat rows. */
export function RochiUserAvatar({
  size = 40,
  className,
  title = "Vos",
}: RochiUserAvatarProps) {
  const icon = Math.max(14, Math.round(size * 0.48));

  return (
    <span
      className={cn("rochi-user-avatar", className)}
      style={{ width: size, height: size }}
      title={title}
      aria-hidden
    >
      <UserRound
        className="rochi-user-avatar__icon"
        style={{ width: icon, height: icon }}
        strokeWidth={2}
      />
    </span>
  );
}
