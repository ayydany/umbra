import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { soundscapes } from "@/data/soundscapes";
import { heard, installFakeAudio } from "@/testing/fake-audio";

import { Engine } from "./engine";

vi.mock("./session", async () => ({
  Session: (await import("@/testing/fake-audio")).FakeSession,
}));
vi.mock("./output", () => ({ createOutput: () => ({}) }));

const [first, second] = soundscapes;
const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);
/** The gain of the volume the tests set, once settled. */
const FULL = 0.25;

describe("Engine", () => {
  let engine: Engine;
  beforeEach(async () => {
    vi.useFakeTimers();
    installFakeAudio();
    engine = new Engine();
    engine.setMasterLevel(0.5);
    await engine.play(first!, {});
    await seconds(5);
    expect(heard().gain).toBeCloseTo(FULL);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("comes back up from where a fade got to, without a jump", async () => {
    engine.fadeOut(20);
    await seconds(15);
    expect(heard().gain).toBeCloseTo(FULL / 4);

    engine.fadeBackIn();
    let last = heard().gain;
    expect(last).toBeCloseTo(FULL / 4);
    for (let i = 0; i < 20; i++) {
      await seconds(0.1);
      const { gain } = heard();
      expect(gain).toBeGreaterThanOrEqual(last - 1e-6);
      expect(gain - last).toBeLessThan(FULL / 10);
      last = gain;
    }
    expect(last).toBeCloseTo(FULL);
  });

  it("fades again from wherever it had come back to", async () => {
    engine.fadeOut(20);
    await seconds(15);
    engine.fadeBackIn();
    await seconds(0.75);
    const { gain } = heard();
    engine.fadeOut(10);
    expect(heard().gain).toBeCloseTo(gain);
    await seconds(10);
    expect(heard().gain).toBe(0);
  });

  it("keeps fading when the volume moves", async () => {
    engine.fadeOut(20);
    await seconds(10);
    engine.setMasterLevel(1);
    await seconds(5);
    expect(heard().gain).toBeCloseTo(1 / 4);
    await seconds(5);
    expect(heard().gain).toBe(0);

    engine.fadeBackIn();
    await seconds(2);
    expect(heard().gain).toBeCloseTo(1);
  });

  it("plays at full volume after a fade that ended in a stop", async () => {
    engine.fadeOut(20);
    await seconds(20);
    void engine.stop();
    await seconds(5);
    expect(heard()).toEqual({ slugs: [], gain: 0 });

    await engine.play(second!, {});
    await seconds(2);
    expect(heard().slugs).toEqual([second!.slug]);
    expect(heard().gain).toBeCloseTo(FULL);
  });

  it.each([
    ["pausing", () => engine.pause()],
    ["stopping", () => engine.stop()],
  ])("isn't cut off when it plays while still %s", async (_, quieten) => {
    void quieten();
    await seconds(0.2);
    await engine.play(first!, {});
    await seconds(5);
    expect(heard().slugs).toEqual([first!.slug]);
    expect(heard().gain).toBeCloseTo(FULL);
  });

  it("stays paused when a pause overtakes a play", async () => {
    const played = engine.play(second!, {});
    void engine.pause();
    expect(await played).toBe(false);
    await seconds(5);
    expect(heard()).toEqual({ slugs: [first!.slug], gain: 0 });
  });
});
