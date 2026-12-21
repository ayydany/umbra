import { beforeEach, describe, expect, it } from "vitest";

import { soundscapeSchema, type Soundscape } from "@/types/soundscape";

import {
  clearMix,
  defaultMix,
  loadMasterLevel,
  loadMix,
  saveMasterLevel,
  saveMix,
} from "./mix";

const soundscape: Soundscape = soundscapeSchema.parse({
  slug: "test",
  title: "Test",
  description: "A test Soundscape.",
  accent: "mauve",
  room: { decay: 2, wet: 0.3 },
  beds: [
    {
      id: "air",
      label: "Air",
      level: 0.6,
      sound: {
        synth: {
          type: "noise",
          color: "brown",
          filter: { type: "lowpass", frequency: 300 },
        },
      },
    },
  ],
  events: [
    {
      id: "drip",
      label: "Drip",
      level: 0.4,
      variations: [{ synth: { type: "drip", frequency: 900 } }],
      gap: [2, 6],
      gain: [-10, -4],
    },
  ],
});

describe("Mix", () => {
  beforeEach(() => localStorage.clear());

  it("starts from the Soundscape's own levels", () => {
    expect(loadMix(soundscape)).toEqual({ air: 0.6, drip: 0.4 });
  });

  it("remembers saved levels", () => {
    saveMix("test", { air: 0.1, drip: 0 });
    expect(loadMix(soundscape)).toEqual({ air: 0.1, drip: 0 });
  });

  it("drops levels for sounds that are gone and defaults new ones", () => {
    saveMix("test", { air: 0.2, retired: 0.9 });
    expect(loadMix(soundscape)).toEqual({ air: 0.2, drip: 0.4 });
  });

  it("ignores a corrupt saved Mix", () => {
    localStorage.setItem("umbra:mix:test", "{not json");
    expect(loadMix(soundscape)).toEqual(defaultMix(soundscape));
    localStorage.setItem("umbra:mix:test", JSON.stringify({ air: 7 }));
    expect(loadMix(soundscape)).toEqual(defaultMix(soundscape));
  });

  it("resets to the defaults", () => {
    saveMix("test", { air: 0.1, drip: 0.1 });
    clearMix("test");
    expect(loadMix(soundscape)).toEqual(defaultMix(soundscape));
  });

  it("keeps each Soundscape's Mix separate", () => {
    saveMix("other", { air: 0.05 });
    expect(loadMix(soundscape).air).toBe(0.6);
  });

  it("remembers the master level, defaulting to 0.8", () => {
    expect(loadMasterLevel()).toBe(0.8);
    saveMasterLevel(0);
    expect(loadMasterLevel()).toBe(0);
    saveMasterLevel(0.35);
    expect(loadMasterLevel()).toBe(0.35);
  });

  it("has a level for the Music, if there is any", () => {
    const [drip] = soundscape.events;
    const music = {
      level: 0.3,
      parts: [{ ...drip!, phrases: drip!.variations }],
    };
    expect(defaultMix({ ...soundscape, music })).toEqual({
      air: 0.6,
      drip: 0.4,
      music: 0.3,
    });
  });
});
