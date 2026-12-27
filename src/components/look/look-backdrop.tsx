import { useEffect, useRef, type ComponentType } from "react";

import type { Look } from "@/types/soundscape";

import { Deep } from "./looks/deep";
import { Dungeon } from "./looks/dungeon";
import { Glade } from "./looks/glade";
import { Lava } from "./looks/lava";
import { Storm } from "./looks/storm";

const ART: Record<Look, ComponentType> = {
  lava: Lava,
  dungeon: Dungeon,
  deep: Deep,
  storm: Storm,
  glade: Glade,
};

/** Longer than most cycles, so any moment in them can come first. */
const CYCLE = 60;

/**
 * A look's moving picture, filling the panel or window it is put in, for
 * `LookPanel` and `SiteLook` to wrap in the look's colours. Each one starts at a random point in its cycle, picked in the
 * browser so pre-built pages stay identical.
 */
export function LookBackdrop({ look }: { look: Look }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.style.setProperty(
      "--look-offset",
      `${-Math.random() * CYCLE}s`,
    );
  }, []);

  const Art = ART[look];
  return (
    <div ref={ref} className="look-art" aria-hidden="true">
      <Art />
    </div>
  );
}
