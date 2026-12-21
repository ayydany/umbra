import type { Draft } from "@/types/draft";
import {
  isFile,
  MUSIC_ID,
  partEvents,
  type Bed,
  type Music,
  type SoundEvent,
  type Soundscape,
} from "@/types/soundscape";

/**
 * What gets auditioned: a Bed, an Event with exactly one Variation (or a Part
 * with one Phrase), or the Music with every Part playing.
 */
export type Playable =
  | { kind: "bed"; bed: Bed }
  | { kind: "event"; event: SoundEvent }
  | { kind: "music"; music: Music };

/** One way a Bed or Event can sound: what ships today, or a Draft. */
export type Version = {
  /** Unique within its Sound, and stable while a Draft is reworked. */
  key: string;
  label: string;
  isDraft: boolean;
  playable: Playable;
};

export type Sound = {
  id: string;
  label: string;
  /** The group it is listed in; a Part is listed under the Music. */
  kind: Playable["kind"];
  /** Not in the Soundscape yet: only its Drafts exist. */
  isNew: boolean;
  versions: Version[];
};

/** Starting values for a sound the Soundscape doesn't have yet. */
const NEW_LEVEL = 0.5;
const NEW_BED = { level: NEW_LEVEL, gain: -6 };
const NEW_EVENT: Omit<SoundEvent, "id" | "label" | "variations"> = {
  level: NEW_LEVEL,
  gap: [20, 60],
  gain: [-14, -8],
  pitch: [1, 1],
  pan: [0, 0],
};

export const draftKey = (version: string) => `draft-${version}`;

/**
 * Every Bed and Event of a Soundscape and its Music, whole and by Part, then
 * new sounds with only Drafts.
 */
export function catalog(
  soundscape: Soundscape,
  allDrafts: readonly Draft[],
): Sound[] {
  const drafts = allDrafts.filter((d) => d.soundscape === soundscape.slug);
  const draftsOf = (id: string) => drafts.filter((d) => d.sound === id);

  const beds = soundscape.beds.map((bed) => bedSound(bed, draftsOf(bed.id)));
  const events = soundscape.events.map((event) =>
    eventSound(event, draftsOf(event.id)),
  );

  const parts = partEvents(soundscape).map((part): Sound => ({
    ...eventSound(part, draftsOf(part.id)),
    kind: "music",
  }));
  const music = soundscape.music
    ? [wholeMusic(soundscape.music), ...parts]
    : [];

  const known = new Set(
    [...beds, ...events, ...music].map((sound) => sound.id),
  );
  const newIds = new Set(
    drafts.map((d) => d.sound).filter((s) => !known.has(s)),
  );
  const added = [...newIds].map((id): Sound => {
    const own = draftsOf(id);
    const sound = own.every((d) => d.isLong)
      ? bedSound({ ...NEW_BED, id, label: id, sound: { file: "" } }, own)
      : eventSound({ ...NEW_EVENT, id, label: id, variations: [] }, own);
    return {
      ...sound,
      isNew: true,
      versions: sound.versions.filter((version) => version.isDraft),
    };
  });
  return [...beds, ...events, ...music, ...added];
}

function wholeMusic(music: Music): Sound {
  return {
    id: MUSIC_ID,
    label: "All Parts together",
    kind: "music",
    isNew: false,
    versions: [
      {
        key: "shipped-1",
        label: music.parts.map((part) => part.label).join(" + "),
        isDraft: false,
        playable: { kind: "music", music },
      },
    ],
  };
}

function bedSound(bed: Bed, drafts: readonly Draft[]): Sound {
  const version = (sound: Bed["sound"]): Playable => ({
    kind: "bed",
    bed: { ...bed, sound },
  });
  return {
    id: bed.id,
    label: bed.label,
    kind: "bed",
    isNew: false,
    versions: [
      {
        key: "shipped-1",
        label: describe(bed.sound),
        isDraft: false,
        playable: version(bed.sound),
      },
      ...drafts.map((draft) => draftVersion(draft, version)),
    ],
  };
}

function eventSound(event: SoundEvent, drafts: readonly Draft[]): Sound {
  const version = (variation: SoundEvent["variations"][number]): Playable => ({
    kind: "event",
    event: { ...event, variations: [variation] },
  });
  return {
    id: event.id,
    label: event.label,
    kind: "event",
    isNew: false,
    versions: [
      ...event.variations.map((variation, i) => ({
        key: `shipped-${i + 1}`,
        label: describe(variation),
        isDraft: false,
        playable: version(variation),
      })),
      ...drafts.map((draft) => draftVersion(draft, version)),
    ],
  };
}

function draftVersion(
  draft: Draft,
  version: (sound: { file: string }) => Playable,
): Version {
  return {
    key: draftKey(draft.version),
    label: draft.version,
    isDraft: true,
    playable: version({ file: draft.url }),
  };
}

/** A file's name, or a Synth's type and settings. */
function describe(
  sound: { file: string } | { synth: { type: string } },
): string {
  if (isFile(sound)) return sound.file.split("/").at(-1)!;
  const { type, ...settings } = sound.synth;
  const values = Object.entries(settings)
    .filter(([, value]) => typeof value !== "object" || Array.isArray(value))
    .map(([name, value]) => `${name} ${String(value)}`);
  return [`${type} Synth`, ...values].join(" · ");
}

/** The one file a version plays, if it isn't a Synth or the whole Music. */
export function fileOf(playable: Playable): string | undefined {
  if (playable.kind === "music") return undefined;
  const sound =
    playable.kind === "bed"
      ? playable.bed.sound
      : playable.event.variations[0]!;
  return isFile(sound) ? sound.file : undefined;
}
