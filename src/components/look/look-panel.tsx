import type { ReactNode } from "react";

import type { Soundscape } from "@/types/soundscape";

import { LookBackdrop } from "./look-backdrop";

/**
 * A panel wearing a Soundscape's look, whatever the rest of the site wears:
 * its colours, its picture, and `children` on top. While `open`, its frame
 * and picture fade away to let the same look on the site show through.
 */
export function LookPanel({
  soundscape: { look, accent },
  open = false,
  className = "",
  children,
}: {
  soundscape: Pick<Soundscape, "look" | "accent">;
  open?: boolean;
  /** For its size, padding and corners. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-look={look}
      data-accent={accent}
      data-open={open ? "" : undefined}
      className={`look-panel ${className}`}
    >
      <LookBackdrop look={look} />
      {children}
    </div>
  );
}
