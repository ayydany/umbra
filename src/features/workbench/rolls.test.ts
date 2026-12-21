import { describe, expect, it } from "vitest";

import { DEFAULT_PINS, rollWith } from "./rolls";

const event = {
  gain: [-20, -10] as [number, number],
  pitch: [0.8, 1.2] as [number, number],
  pan: [-0.5, 0.5] as [number, number],
};

describe("rollWith", () => {
  it("holds each value where it is pinned", () => {
    expect(
      rollWith(event, { gain: "low", pitch: "high", pan: "middle" }),
    ).toEqual({ gain: -20, pitch: 1.2, pan: 0 });
  });

  it("gives the same roll every time by default", () => {
    expect(rollWith(event, DEFAULT_PINS)).toEqual(
      rollWith(event, DEFAULT_PINS),
    );
  });

  it("rolls within the Event's ranges when random", () => {
    const pins = { gain: "random", pitch: "random", pan: "random" } as const;
    for (const value of [0, 0.3, 0.999]) {
      const roll = rollWith(event, pins, () => value);
      expect(roll.gain).toBeCloseTo(-20 + 10 * value);
      expect(roll.pitch).toBeCloseTo(0.8 + 0.4 * value);
      expect(roll.pan).toBeCloseTo(-0.5 + value);
    }
  });
});
