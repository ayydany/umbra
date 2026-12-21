import { describe, expect, it } from "vitest";

import type { SoundEvent } from "@/types/soundscape";

import { EventSchedule, type Random } from "./schedule";

/** A small seeded generator, so failures reproduce. */
function seeded(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function event(overrides: Partial<SoundEvent> = {}): SoundEvent {
  return {
    id: "drip",
    label: "Dripping water",
    level: 0.5,
    variations: [
      { synth: { type: "drip", frequency: 800 } },
      { synth: { type: "drip", frequency: 1000 } },
      { synth: { type: "drip", frequency: 1200 } },
    ],
    gap: [4, 12],
    gain: [-14, -4],
    pitch: [0.8, 1.3],
    pan: [-0.8, 0.8],
    ...overrides,
  };
}

const always = () => true;

describe("EventSchedule", () => {
  it("spaces plays within the Event's gap range", () => {
    const schedule = new EventSchedule([event()], 0, always, seeded(1));
    const times = schedule.due(3600).map((play) => play.time);

    expect(times.length).toBeGreaterThan(200);
    for (let i = 1; i < times.length; i++) {
      const gap = times[i]! - times[i - 1]!;
      expect(gap).toBeGreaterThanOrEqual(4);
      expect(gap).toBeLessThanOrEqual(12);
    }
  });

  it("starts the first play within one gap of the start", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const schedule = new EventSchedule([event()], 100, always, seeded(seed));
      const [first] = schedule.due(200);
      expect(first!.time).toBeGreaterThanOrEqual(100);
      expect(first!.time).toBeLessThanOrEqual(112);
    }
  });

  it("keeps every roll within the Event's ranges", () => {
    const schedule = new EventSchedule([event()], 0, always, seeded(2));
    for (const play of schedule.due(3600)) {
      expect(play.gain).toBeGreaterThanOrEqual(-14);
      expect(play.gain).toBeLessThanOrEqual(-4);
      expect(play.pitch).toBeGreaterThanOrEqual(0.8);
      expect(play.pitch).toBeLessThanOrEqual(1.3);
      expect(play.pan).toBeGreaterThanOrEqual(-0.8);
      expect(play.pan).toBeLessThanOrEqual(0.8);
    }
  });

  it("picks every Variation over time", () => {
    const schedule = new EventSchedule([event()], 0, always, seeded(3));
    const picked = new Set(schedule.due(3600).map((play) => play.variation));
    expect([...picked].sort()).toEqual([0, 1, 2]);
  });

  it("never schedules the same moment twice across calls", () => {
    const schedule = new EventSchedule([event()], 0, always, seeded(4));
    const first = schedule.due(60);
    const second = schedule.due(120);
    expect(second.every((play) => play.time >= 60)).toBe(true);
    expect(first.every((play) => play.time < 60)).toBe(true);
  });

  it("emits nothing for a silent Event but keeps its rhythm", () => {
    let audible = false;
    const schedule = new EventSchedule([event()], 0, () => audible, seeded(5));
    expect(schedule.due(600)).toEqual([]);

    audible = true;
    const plays = schedule.due(660);
    expect(plays.length).toBeGreaterThan(0);
    expect(plays.every((play) => play.time >= 600)).toBe(true);
  });

  it("merges several Events in time order", () => {
    const schedule = new EventSchedule(
      [event(), event({ id: "chant", gap: [30, 60] })],
      0,
      always,
      seeded(6),
    );
    const plays = schedule.due(600);
    const times = plays.map((play) => play.time);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(plays.map((play) => play.eventId))).toEqual(
      new Set(["drip", "chant"]),
    );
  });

  it("brings the Music's lead Part in soon after the start", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const lead = { ...event({ gap: [30, 60] }), part: "lead" as const };
      const schedule = new EventSchedule([lead], 100, always, seeded(seed));
      expect(schedule.due(200)[0]!.time).toBe(102);
    }
  });

  it("never plays the same Phrase of a Part twice running", () => {
    const part = { ...event(), part: "other" as const };
    const schedule = new EventSchedule([part], 0, always, seeded(7));
    const picked = schedule.due(3600).map((play) => play.variation);
    expect(new Set(picked)).toEqual(new Set([0, 1, 2]));
    for (let i = 1; i < picked.length; i++) {
      expect(picked[i]).not.toBe(picked[i - 1]);
    }
  });

  it("repeats a Part's only Phrase", () => {
    const [only] = event().variations;
    const part = { ...event({ variations: [only!] }), part: "lead" as const };
    const schedule = new EventSchedule([part], 0, always, seeded(8));
    expect(schedule.due(600).every((play) => play.variation === 0)).toBe(true);
  });
});
