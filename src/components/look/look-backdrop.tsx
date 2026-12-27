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
 * A look's moving picture, filling whatever it is put in: a card or the
 * whole window. Put it first inside a positioned element that has the same
 * `data-look` and `data-accent`, and give the content `relative` so it sits
 * on top. Each one starts at a random point in its cycle, picked in the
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
