import { describe, expect, it } from "vitest";

import { findSoundscape } from "@/data/soundscapes";
import type { Draft } from "@/types/draft";

import { stage } from "./auditioner";
import { catalog, fileOf } from "./catalog";

const dredge = findSoundscape("lovecraftian-dredge")!;

function draft(sound: string, version: string, isLong = false): Draft {
  return {
    soundscape: dredge.slug,
    sound,
    version,
    url: `/@workbench/audio/${sound}/${version}.webm`,
    isLong,
  };
}

const find = (drafts: Draft[], id: string) =>
  catalog(dredge, drafts).find((sound) => sound.id === id)!;

describe("catalog", () => {
  it("lists Drafts after what ships", () => {
    const sound = find(
      [draft("it-rises", "v1"), draft("it-rises", "v2")],
      "it-rises",
    );
    expect(sound.versions.map((v) => [v.key, v.isDraft])).toEqual([
      ["shipped-1", false],
      ["draft-v1", true],
      ["draft-v2", true],
    ]);
  });

  it("gives a Draft the settings of the Event it is for", () => {
    const event = dredge.events.find((e) => e.id === "it-rises")!;
    const { playable } = find([draft("it-rises", "v1")], "it-rises")
      .versions[1]!;
    expect(playable).toEqual({
      kind: "event",
      event: {
        ...event,
        variations: [{ file: "/@workbench/audio/it-rises/v1.webm" }],
      },
    });
  });

  it("lists a sound the Soundscape doesn't have yet by its Drafts alone", () => {
    const short = find([draft("bell", "v1")], "bell");
    const long = find([draft("fog", "v1", true)], "fog");
    expect([short.isNew, short.kind]).toEqual([true, "event"]);
    expect([long.isNew, long.kind]).toEqual([true, "bed"]);
    expect(long.versions.map((v) => v.key)).toEqual(["draft-v1"]);
  });

  it("ignores Drafts for other Soundscapes", () => {
    const other = { ...draft("bell", "v1"), soundscape: "elsewhere" };
    expect(catalog(dredge, [other]).some((s) => s.isNew)).toBe(false);
  });
});

describe("stage", () => {
  const { playable } = find([draft("it-rises", "v1")], "it-rises").versions[1]!;

  it("plays the sound alone unless the full Soundscape is asked for", () => {
    for (const setting of ["dry", "room"] as const) {
      const { beds, events } = stage(dredge, playable, setting);
      expect([beds.length, events.length]).toEqual([0, 1]);
    }
  });

  it("drops the reverb only when dry", () => {
    expect(stage(dredge, playable, "dry").room.wet).toBe(0);
    expect(stage(dredge, playable, "room").room).toEqual(dredge.room);
  });

  it("swaps the Draft in for the shipped sound", () => {
    const { beds, events } = stage(dredge, playable, "full");
    expect(beds).toEqual(dredge.beds);
    expect(events).toHaveLength(dredge.events.length);
    const own = events.filter((e) => e.id === "it-rises");
    expect(own.map((event) => fileOf({ kind: "event", event }))).toEqual([
      "/@workbench/audio/it-rises/v1.webm",
    ]);
  });
});
