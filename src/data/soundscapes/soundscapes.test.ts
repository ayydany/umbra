import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { isFile, partEvents } from "../../types/soundscape";

import { credits } from "../credits";
import { soundscapes } from "./index";

const audioDir = join(import.meta.dirname, "../../../public/audio");

describe.each(soundscapes.map((s) => [s.title, s] as const))(
  "%s",
  (_title, soundscape) => {
    const sounds = [
      ...soundscape.beds.map((bed) => bed.sound),
      ...soundscape.events.flatMap((event) => event.variations),
      ...partEvents(soundscape).flatMap((part) => part.variations),
    ];
    const files = sounds.filter(isFile).map((sound) => sound.file);

    it("names only audio files that exist", () => {
      for (const file of files) {
        expect(existsSync(join(audioDir, file)), file).toBe(true);
      }
    });

    it("credits every audio file it uses", () => {
      const credited = new Set(credits.map((credit) => credit.file));
      for (const file of files) expect(credited, file).toContain(file);
    });

    it("has a slider count a listener can manage", () => {
      const sliders = soundscape.beds.length + soundscape.events.length;
      expect(sliders).toBeGreaterThanOrEqual(4);
      expect(sliders).toBeLessThanOrEqual(8);
    });
  },
);

it("gives every Soundscape its own slug", () => {
  const slugs = soundscapes.map((s) => s.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
});
