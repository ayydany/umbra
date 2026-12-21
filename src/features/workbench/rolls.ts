import { between, type Random, type Roll } from "@/lib/audio/schedule";
import type { Range, SoundEvent } from "@/types/soundscape";

/** Where in an Event's range a play lands: at random, or held in place. */
export const PINS = ["random", "low", "middle", "high"] as const;
export type Pin = (typeof PINS)[number];
export type Pins = Record<keyof Roll, Pin>;

/** Held in place, so two versions differ only in themselves. */
export const DEFAULT_PINS: Pins = {
  gain: "middle",
  pitch: "middle",
  pan: "middle",
};

export function rollWith(
  event: Pick<SoundEvent, keyof Roll>,
  pins: Pins,
  random: Random = Math.random,
): Roll {
  const pick = (range: Range, pin: Pin) => {
    if (pin === "random") return between(range, random);
    return between(range, () => ({ low: 0, middle: 0.5, high: 1 })[pin]);
  };
  return {
    gain: pick(event.gain, pins.gain),
    pitch: pick(event.pitch, pins.pitch),
    pan: pick(event.pan, pins.pan),
  };
}
