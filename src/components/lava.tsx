import { useEffect, useRef } from "react";

/** Longer than any blob's cycle, so every phase is reachable. */
const CYCLE = 60;

/**
 * Slow lava-lamp blobs in the Soundscape's colour, for a `.scene` card.
 * Put it first inside a `relative overflow-hidden` element and give the
 * content `relative` so it sits on top. Each lamp starts at a random point
 * in its cycle, picked in the browser so pre-built pages stay identical.
 */
export function Lava() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.style.setProperty(
      "--lava-offset",
      `${-Math.random() * CYCLE}s`,
    );
  }, []);

  return (
    <div ref={ref} className="lava" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
