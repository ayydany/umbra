import { describe, expect, it } from "vitest";

import type { Music, SoundEvent } from "@/types/soundscape";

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

/** Music of one Part for each of `gaps`, with an Event's Variations. */
function music(...gaps: [number, number][]): { events: []; music: Music } {
  const { variations: phrases, gain, pitch, pan } = event();
  const parts = gaps.map((gap, i) => ({
    id: `part-${i + 1}`,
    label: "Part",
    phrases,
    gap,
    gain,
    pitch,
    pan,
  }));
  return { events: [], music: { level: 0.5, parts } };
}

const always = () => true;

describe("EventSchedule", () => {
  it("spaces plays within the Event's gap range", () => {
    const schedule = new EventSchedule(
      { events: [event()] },
      0,
      always,
      seeded(1),
    );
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
      const schedule = new EventSchedule(
        { events: [event()] },
        100,
        always,
        seeded(seed),
      );
      const [first] = schedule.due(200);
      expect(first!.time).toBeGreaterThanOrEqual(100);
      expect(first!.time).toBeLessThanOrEqual(112);
    }
  });

  it("keeps every roll within the Event's ranges", () => {
    const schedule = new EventSchedule(
      { events: [event()] },
      0,
      always,
      seeded(2),
    );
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
    const schedule = new EventSchedule(
      { events: [event()] },
      0,
      always,
      seeded(3),
    );
    const picked = new Set(schedule.due(3600).map((play) => play.variation));
    expect(picked).toEqual(new Set(event().variations));
  });

  it("never schedules the same moment twice across calls", () => {
    const schedule = new EventSchedule(
      { events: [event()] },
      0,
      always,
      seeded(4),
    );
    const first = schedule.due(60);
    const second = schedule.due(120);
    expect(second.every((play) => play.time >= 60)).toBe(true);
    expect(first.every((play) => play.time < 60)).toBe(true);
  });

  it("emits nothing for a silent Event but keeps its rhythm", () => {
    let audible = false;
    const schedule = new EventSchedule(
      { events: [event()] },
      0,
      () => audible,
      seeded(5),
    );
    expect(schedule.due(600)).toEqual([]);

    audible = true;
    const plays = schedule.due(660);
    expect(plays.length).toBeGreaterThan(0);
    expect(plays.every((play) => play.time >= 600)).toBe(true);
  });

  it("merges several Events in time order", () => {
    const schedule = new EventSchedule(
      { events: [event(), event({ id: "chant", gap: [30, 60] })] },
      0,
      always,
      seeded(6),
    );
    const plays = schedule.due(600);
    const times = plays.map((play) => play.time);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(plays.map((play) => play.event.id))).toEqual(
      new Set(["drip", "chant"]),
    );
  });

  it("asks whether an Event is audible, and a Part by the Music's slider", () => {
    const asked = new Set<string>();
    const schedule = new EventSchedule(
      { ...music([4, 12], [4, 12]), events: [event()] },
      0,
      ({ id, sliderId }) => {
        asked.add(`${id} by ${sliderId}`);
        return sliderId === "music";
      },
      seeded(9),
    );
    const heard = new Set(schedule.due(600).map((play) => play.event.id));
    expect(asked).toEqual(
      new Set([
        "drip by drip",
        "music-part-1 by music",
        "music-part-2 by music",
      ]),
    );
    expect(heard).toEqual(new Set(["music-part-1", "music-part-2"]));
  });

  it("brings the Music's first Part in soon after the start", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const parts = music([30, 60], [30, 60]);
      const schedule = new EventSchedule(parts, 100, always, seeded(seed));
      const plays = schedule.due(200);
      const first = plays.find((play) => play.event.id === "music-part-1");
      expect(first!.time).toBe(102);
    }
  });

  it("never plays the same Phrase of a Part twice running", () => {
    const schedule = new EventSchedule(music([4, 12]), 0, always, seeded(7));
    const picked = schedule.due(3600).map((play) => play.variation);
    expect(new Set(picked)).toEqual(new Set(event().variations));
    for (let i = 1; i < picked.length; i++) {
      expect(picked[i]).not.toBe(picked[i - 1]);
    }
  });

  it("repeats a Part's only Phrase", () => {
    const { music: whole } = music([4, 12]);
    const [part] = whole.parts;
    const [only] = part!.phrases;
    const single = { ...whole, parts: [{ ...part!, phrases: [only!] }] };
    const schedule = new EventSchedule(
      { events: [], music: single },
      0,
      always,
      seeded(8),
    );
    const plays = schedule.due(600);
    expect(plays.length).toBeGreaterThan(1);
    expect(plays.every((play) => play.variation === only)).toBe(true);
  });
});
