import { useEffect } from "react";

/** Milliseconds without the listener doing anything before controls recede. */
export const IDLE = 3000;

const ACTIONS = ["pointermove", "pointerdown", "wheel", "keydown"] as const;

/**
 * While `active`, leaves the listener alone with the picture: whatever has the
 * class `recedes` fades away once they have done nothing for a while, and
 * returns as soon as they do. See `data-immersed` in global.css.
 */
export function useImmersion(active: boolean) {
  useEffect(() => {
    if (!active) return;
    // On <html>, as the header and footer recede as well.
    const { dataset } = document.documentElement;
    let timer: ReturnType<typeof setTimeout>;
    let hasMouse = false;

    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Touch leaves whatever was tapped last in :hover.
        const inUse = document.querySelector(
          hasMouse
            ? ".recedes:hover, .recedes :focus-visible"
            : ".recedes :focus-visible",
        );
        if (inUse) wait();
        else dataset.immersed = "";
      }, IDLE);
    };
    const onAction = (event: Event) => {
      if (event instanceof PointerEvent) {
        // Browsers can report a move when only the page under it changed.
        const still = event.movementX === 0 && event.movementY === 0;
        if (event.type === "pointermove" && still) return;
        hasMouse = event.pointerType === "mouse";
      }
      delete dataset.immersed;
      wait();
    };

    wait();
    const options = { capture: true, passive: true };
    for (const type of ACTIONS) addEventListener(type, onAction, options);
    return () => {
      clearTimeout(timer);
      for (const type of ACTIONS) removeEventListener(type, onAction, options);
      delete dataset.immersed;
    };
  }, [active]);
}
