import { beforeEach, describe, expect, it } from "vitest";

import { soundscapeSchema, type Soundscape } from "@/types/soundscape";

import {
  loadMasterLevel,
  loadMix,
  resetMix,
  saveLevel,
  saveMasterLevel,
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

const [drip] = soundscape.events;
const musical: Soundscape = {
  ...soundscape,
  music: { level: 0.3, parts: [{ ...drip!, phrases: drip!.variations }] },
};

/** As an earlier visit left it; the key and format must stay readable. */
const store = (json: string) => localStorage.setItem("umbra:mix:test", json);

describe("Mix", () => {
  beforeEach(() => localStorage.clear());

  it("starts from the Soundscape's own levels", () => {
    expect(loadMix(soundscape)).toEqual({ air: 0.6, drip: 0.4 });
    expect(loadMix(musical)).toEqual({ air: 0.6, drip: 0.4, music: 0.3 });
  });

  it("remembers each level as it is saved", () => {
    saveLevel(soundscape, "air", 0.1);
    saveLevel(soundscape, "drip", 0);
    expect(loadMix(soundscape)).toEqual({ air: 0.1, drip: 0 });
  });

  it("drops levels for sounds that are gone and defaults new ones", () => {
    store(JSON.stringify({ air: 0.2, retired: 0.9 }));
    expect(loadMix(soundscape)).toEqual({ air: 0.2, drip: 0.4 });
  });

  it.each(["{not json", JSON.stringify({ air: 7 })])(
    "ignores a corrupt saved Mix: %s",
    (json) => {
      store(json);
      expect(loadMix(soundscape)).toEqual({ air: 0.6, drip: 0.4 });
    },
  );

  it("resets to the defaults, leaving nothing behind", () => {
    saveLevel(musical, "air", 0.1);
    expect(resetMix(musical)).toEqual({ air: 0.6, drip: 0.4, music: 0.3 });
    expect(localStorage).toHaveLength(0);
  });

  it("leaves the Music alone when reset, even when it is off", () => {
    saveLevel(musical, "air", 0.1);
    saveLevel(musical, "music", 0);
    const mix = { air: 0.6, drip: 0.4, music: 0 };
    expect(resetMix(musical)).toEqual(mix);
    expect(loadMix(musical)).toEqual(mix);
  });

  it("keeps each Soundscape's Mix separate", () => {
    saveLevel({ ...soundscape, slug: "other" }, "air", 0.05);
    expect(loadMix(soundscape).air).toBe(0.6);
  });

  it("remembers the master level, defaulting to 0.8", () => {
    expect(loadMasterLevel()).toBe(0.8);
    saveMasterLevel(0);
    expect(loadMasterLevel()).toBe(0);
    saveMasterLevel(0.35);
    expect(loadMasterLevel()).toBe(0.35);
  });
});
