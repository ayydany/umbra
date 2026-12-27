import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from "react";

import type { Cue, OnCue } from "@/types/cue";

/**
 * Where a picture hears of what is about to play. Without one, as on a card,
 * there is no sound to follow and the picture moves on its own clock.
 */
export const CueContext = createContext<OnCue | undefined>(undefined);

/**
 * Ties part of a picture to an Event. Spread what it returns onto each
 * element that should move with the sound. In CSS, such an element is:
 *
 * - without `data-cue`: on its own clock;
 * - `data-cue="off"`: waiting for its Event, with no animation;
 * - `data-cue="on"`: to be animated once. `--cue-in` is how long until the
 *   Event is heard, `--cue-for` how long it lasts, and `--cue-state` whether
 *   the sound is paused.
 *
 * It is off again once an animation on any of those elements ends.
 * `isSeen` picks which plays of the Event get a picture: all, by default.
 */
export function useCue(eventId: string, isSeen?: (cue: Cue) => boolean) {
  const onCue = useContext(CueContext);
  const [cue, setCue] = useState<Cue>();
  const hear = useEffectEvent((heard: Cue) => {
    if (heard.eventId === eventId && (isSeen?.(heard) ?? true)) setCue(heard);
  });
  useEffect(() => onCue?.((heard) => hear(heard)), [onCue]);

  if (!onCue) return {};
  if (!cue) return { "data-cue": "off" };
  return {
    "data-cue": "on",
    style: {
      "--cue-in": `${cue.startsIn}s`,
      "--cue-for": `${cue.duration}s`,
    } as CSSProperties,
    onAnimationEnd: (event: AnimationEvent) => {
      // Not one that bubbled up from something inside it.
      if (event.target === event.currentTarget) setCue(undefined);
    },
  };
}
