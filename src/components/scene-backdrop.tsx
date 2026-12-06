import { useEffect, useRef } from "react";

import type { Backdrop } from "@/types/soundscape";

/** Longer than any layer's cycle, so every phase is reachable. */
const CYCLE = 60;

/**
 * What moves behind a `.scene` card, in the Soundscape's colour: lava-lamp
 * blobs, or rolling water with glints of light. Put it first inside a
 * `relative overflow-hidden` element and give the content `relative` so it
 * sits on top. Each card starts at a random point in its cycle, picked in
 * the browser so pre-built pages stay identical.
 */
export function SceneBackdrop({ kind }: { kind: Backdrop }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.style.setProperty(
      "--backdrop-offset",
      `${-Math.random() * CYCLE}s`,
    );
  }, []);

  return (
    <div ref={ref} className={kind} aria-hidden="true">
      {kind === "lava" ? (
        <>
          <span />
          <span />
          <span />
          <span />
        </>
      ) : (
        <>
          <span className="glint" />
          <span className="glint" />
          <span className="glint" />
          <span className="wave" />
          <span className="wave" />
          <span className="wave" />
        </>
      )}
    </div>
  );
}
