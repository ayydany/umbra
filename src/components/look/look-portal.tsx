import type { ReactNode } from "react";

import type { Soundscape } from "@/types/soundscape";

import { LookBackdrop } from "./look-backdrop";

/**
 * A way into a Soundscape: its picture seen through a doorway built from
 * what the place is made of, with `children` at the foot of it. Inside a
 * link, it draws the visitor in when hovered or focused.
 */
export function LookPortal({
  soundscape: { look, accent },
  children,
}: {
  soundscape: Pick<Soundscape, "look" | "accent">;
  children: ReactNode;
}) {
  return (
    <div data-look={look} data-accent={accent} className="look-portal">
      <div className="look-portal-view">
        <LookBackdrop look={look} />
      </div>
      {children}
    </div>
  );
}
