import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installFakeAudio } from "@/testing/fake-audio";
import type { Cue } from "@/types/cue";
import type { SoundEvent, Soundscape } from "@/types/soundscape";

import type { AudioFiles } from "./audio-files";
import { playEventSynth } from "./event-synths";
import { Session } from "./session";

vi.mock("./buffers", () => ({ impulseResponse: () => ({}) }));
/** Every Synth lasts 3 s. */
vi.mock("./event-synths", () => ({
  playEventSynth: vi.fn((_ctx, _synth, _out, t: number) => t + 3),
}));

const drip: SoundEvent = {
  id: "drip",
  label: "Dripping water",
  level: 0.5,
  variations: [{ synth: { type: "drip", frequency: 800 } }],
  gap: [5, 10],
  gain: [-14, -4],
  pitch: [1, 1],
  pan: [-0.8, 0.8],
};

const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);

describe("a Session's Cues", () => {
  let cues: (Cue & { heardAt: number })[];
  let session: Session;

  async function start(
    soundscape: Partial<Soundscape>,
    levels: Record<string, number> = {},
    load: () => Promise<AudioBuffer> = () => Promise.reject(new Error("gone")),
  ) {
    const ctx = new AudioContext();
    await ctx.resume();
    session = new Session(
      ctx,
      {
        slug: "cave",
        title: "Cave",
        description: "",
        accent: "mauve",
        look: "lava",
        room: { decay: 1, wet: 0 },
        beds: [],
        events: [],
        ...soundscape,
      },
      levels,
      ctx.createGain(),
      { load } as unknown as AudioFiles,
      {
        onCue: (cue) =>
          cues.push({ ...cue, heardAt: ctx.currentTime + cue.startsIn }),
      },
    );
    session.start(0, 0);
  }

  beforeEach(() => {
    cues = [];
    vi.mocked(playEventSynth).mockClear();
    vi.useFakeTimers();
    installFakeAudio();
    const FakeNode = class {
      connect = <T>(node: T) => node;
      disconnect = () => {};
    };
    vi.stubGlobal("ConvolverNode", FakeNode);
    vi.stubGlobal("StereoPannerNode", FakeNode);
  });
  afterEach(() => {
    session.stop(0, 0);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("come shortly before each Event, and say when it is heard", async () => {
    await start({ events: [drip] });
    await seconds(120);

    const played = vi.mocked(playEventSynth).mock.calls.map((call) => call[3]);
    expect(played.length).toBeGreaterThan(10);
    expect(cues).toHaveLength(played.length);
    cues.forEach((cue, i) => {
      expect(cue.eventId).toBe("drip");
      expect(cue.heardAt).toBeCloseTo(played[i]!);
      expect(cue.startsIn).toBeGreaterThanOrEqual(0);
      expect(cue.startsIn).toBeLessThanOrEqual(2);
      expect(cue.duration).toBeCloseTo(3);
      expect(cue.gain).toBeGreaterThanOrEqual(-14);
      expect(cue.gain).toBeLessThanOrEqual(-4);
    });
  });

  it("don't come for an Event at zero, until it is turned up", async () => {
    await start({ events: [drip] }, { drip: 0 });
    await seconds(120);
    expect(cues).toEqual([]);

    session.setLevel("drip", 0.5);
    await seconds(30);
    expect(cues.length).toBeGreaterThan(0);
  });

  it("don't come for the Music", async () => {
    await start({
      music: {
        level: 0.5,
        parts: [
          {
            id: "pads",
            label: "Pads",
            phrases: drip.variations,
            gap: [5, 10],
            gain: [-14, -4],
            pitch: [1, 1],
            pan: [0, 0],
          },
        ],
      },
    });
    await seconds(60);
    expect(playEventSynth).toHaveBeenCalled();
    expect(cues).toEqual([]);
  });

  it("don't come for a file that can't be played", async () => {
    await start({
      events: [{ ...drip, variations: [{ file: "cave/drip.webm" }] }],
    });
    await seconds(60);
    expect(cues).toEqual([]);
  });
});
