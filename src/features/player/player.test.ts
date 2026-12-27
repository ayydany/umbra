import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { findSoundscape } from "@/data/soundscapes";
import { loadMix } from "@/lib/mix";
import { heard, heardLevels, installFakeAudio } from "@/testing/fake-audio";

import { Player } from "./player";

vi.mock("@/lib/audio/session", async () => ({
  Session: (await import("@/testing/fake-audio")).FakeSession,
}));
vi.mock("@/lib/audio/output", () => ({ createOutput: () => ({}) }));

const dungeon = findSoundscape("wizard-in-a-dungeon")!;
const dredge = findSoundscape("lovecraftian-dredge")!;
const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);

describe("Player", () => {
  let player: Player;
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    installFakeAudio();
    player = new Player();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("tells subscribers what is playing, once per change", async () => {
    const states: unknown[] = [];
    const unsubscribe = player.subscribe(() => states.push(player.state()));
    await player.play(dungeon);
    void player.pause();
    await player.play(dredge);
    expect(states).toEqual([
      { current: dungeon, status: "playing" },
      { current: dungeon, status: "paused" },
      { current: dredge, status: "playing" },
    ]);

    unsubscribe();
    void player.pause();
    expect(states).toHaveLength(3);
  });

  it("stays stopped when a media key pauses it before anything plays", async () => {
    await player.pause();
    expect(player.state()).toEqual({ current: undefined, status: "stopped" });
  });

  it("makes one engine for two plays at once, and plays the last", async () => {
    await Promise.all([player.play(dungeon), player.play(dredge)]);
    await seconds(5);
    // `heard` throws if there are two.
    expect(heard().slugs).toEqual([dredge.slug]);
    expect(player.state().current).toBe(dredge);
  });

  it("plays at the volume and the Mix the listener left", async () => {
    player.setMasterLevel(0.5);
    player.setLevel(dungeon, "torch", 0.1);
    player.setLevel(dungeon, "music", 0);
    await player.play(dungeon);
    await seconds(5);
    expect(heard().gain).toBeCloseTo(0.25);
    expect(heardLevels()).toEqual(loadMix(dungeon));
    expect(heardLevels()).toMatchObject({ torch: 0.1, music: 0 });
  });

  it("saves a level, and is heard at once only where it plays", async () => {
    await player.play(dungeon);
    const before = { ...heardLevels() };
    const [bed] = dredge.beds;
    player.setLevel(dredge, bed!.id, 0.01);
    expect(loadMix(dredge)[bed!.id]).toBe(0.01);
    expect(heardLevels()).toEqual(before);

    player.setLevel(dungeon, "torch", 0.02);
    expect(loadMix(dungeon).torch).toBe(0.02);
    expect(heardLevels()).toEqual({ ...before, torch: 0.02 });
  });

  it("resets what is heard along with the saved Mix, but not the Music", async () => {
    const defaults = loadMix(dungeon);
    await player.play(dungeon);
    player.setLevel(dungeon, "torch", 0.02);
    player.setLevel(dungeon, "music", 0);
    player.resetMix(dungeon);
    expect(heardLevels()).toEqual({ ...defaults, music: 0 });
    expect(loadMix(dungeon)).toEqual({ ...defaults, music: 0 });
  });
});
