import { z } from "zod";

/**
 * A Soundscape is pure data: its Beds play continuously and its Events recur
 * at random moments. Each makes its sound from an audio file in
 * `public/audio` or from one of the built-in Synths below. Terms are defined
 * in GLOSSARY.md.
 */

const range = z
  .tuple([z.number(), z.number()])
  .refine(([min, max]) => min <= max, "min must not exceed max");

/** A [min, max] pair from which each playback picks at random. */
export type Range = z.infer<typeof range>;

const filter = z.object({
  type: z.enum(["lowpass", "highpass", "bandpass"]),
  frequency: z.number().positive(),
  q: z.number().positive().default(0.7),
});

/** Synths that play continuously, for Beds. */
const bedSynth = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("noise"),
    color: z.enum(["white", "pink", "brown"]),
    filter,
    /** Slow swells in loudness, like gusts of wind or waves. */
    swell: z
      .object({
        /** Swells per second. */
        rate: z.number().positive(),
        /** 0 is steady, 1 swells from silence to full. */
        depth: z.number().min(0).max(1),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("drone"),
    /** Hz of each held tone. */
    frequencies: z.array(z.number().positive()).min(1),
    waveform: z.enum(["sine", "triangle", "sawtooth"]),
    /** Lowpass cutoff in Hz; it drifts slowly around this value. */
    cutoff: z.number().positive(),
    /**
     * 0..1: how much the drone beats, swells and drifts. 1 breathes like
     * something alive; near 0 it holds still, with only a faint shimmer.
     */
    motion: z.number().min(0).max(1).default(1),
  }),
  z.object({
    type: z.literal("crackle"),
    /** Pops per second: about 10 for a fire, hundreds for rain. */
    density: z.number().positive(),
    /** Hz the pops centre on. */
    tone: z.number().positive(),
    /** 0..1: how much low, steady rush sits under the pops. */
    body: z.number().min(0).max(1),
  }),
  z.object({
    type: z.literal("lapping"),
    /** Laps per second on average; they bunch up as each swell passes. */
    rate: z.number().positive(),
    /** Hz the hollow ring of each lap centres on. */
    tone: z.number().positive(),
    /** Seconds between swells. */
    swell: z.number().positive(),
    /** 0..1: how much low, slow wash sits under the laps. */
    body: z.number().min(0).max(1),
  }),
]);

/** Synths that make one short sound, for Event Variations. */
const eventSynth = z.discriminatedUnion("type", [
  z.object({ type: z.literal("drip"), frequency: z.number().positive() }),
  z.object({
    type: z.literal("chime"),
    frequency: z.number().positive(),
    /** Seconds for the ring to fade. */
    decay: z.number().positive(),
  }),
  z.object({
    type: z.literal("bubble"),
    frequency: z.number().positive(),
    count: z.number().int().positive(),
  }),
  z.object({
    type: z.literal("creak"),
    /** Hz of the stick-slip judder. */
    frequency: z.number().positive(),
    /** Hz the wood resonates at. */
    tone: z.number().positive(),
    duration: z.number().positive(),
  }),
  z.object({ type: z.literal("thunder"), duration: z.number().positive() }),
  z.object({
    type: z.literal("roar"),
    frequency: z.number().positive(),
    duration: z.number().positive(),
  }),
  z.object({
    type: z.literal("chant"),
    frequency: z.number().positive(),
    vowel: z.enum(["ah", "oo", "eh"]),
    duration: z.number().positive(),
  }),
  z.object({ type: z.literal("whisper"), duration: z.number().positive() }),
  z.object({ type: z.literal("rustle"), duration: z.number().positive() }),
  z.object({ type: z.literal("chain"), count: z.number().int().positive() }),
  z.object({
    type: z.literal("splash"),
    tone: z.number().positive(),
    duration: z.number().positive(),
  }),
  z.object({
    type: z.literal("pad"),
    /** Hz of each note held in the chord. */
    frequencies: z.array(z.number().positive()).min(1),
    /** Lowpass cutoff in Hz at the height of the swell. */
    cutoff: z.number().positive(),
    /** Seconds to swell in and die away. */
    duration: z.number().positive(),
  }),
  z.object({
    type: z.literal("pluck"),
    /** Hz of each note, in the order they are plucked. */
    frequencies: z.array(z.number().positive()).min(1),
    /** Seconds between notes, give or take a player's timing. */
    spacing: z.number().positive(),
    /** Seconds for each string to ring out. */
    decay: z.number().positive(),
  }),
]);

/** A path under `public/audio`, such as `dungeon/drip-1.webm`. */
const file = z.object({ file: z.string().regex(/^[a-z0-9-]+\/[\w.-]+$/) });

const slider = {
  /** Unique within its Soundscape: it keys the listener's Mix. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1),
  /** Where the slider starts, 0..1. */
  level: z.number().min(0).max(1),
};

const bed = z.object({
  ...slider,
  sound: z.union([file, z.object({ synth: bedSynth })]),
  /** Loudness in dB relative to full scale, to balance it against the rest. */
  gain: z.number().max(0).default(0),
});

const variations = z
  .array(z.union([file, z.object({ synth: eventSynth })]))
  .min(1);

/** When each play of an Event or a Part comes, and how it varies. */
const recurrence = {
  /** Seconds between plays: each gap is picked at random from this range. */
  gap: range,
  /** dB: each play's loudness is picked at random from this range. */
  gain: range,
  /** Playback-rate multiplier: 1 is as recorded or as specified. */
  pitch: range.default([1, 1]),
  /** -1 is hard left, 1 hard right. */
  pan: range.default([0, 0]),
};

const event = z.object({ ...slider, variations, ...recurrence });

/**
 * One strand of the Music, such as its pads. Its Phrases recur like an
 * Event's Variations. Parts share a key, so any of them can overlap.
 */
const part = z.object({
  id: slider.id,
  label: slider.label,
  phrases: variations,
  ...recurrence,
});

/** The id of the Music's slider in a Mix, and the start of each Part's id. */
export const MUSIC_ID = "music";

/** A Part's id among a Soundscape's sounds, such as `music-pads`. */
export const partId = ({ id }: { id: string }) => `${MUSIC_ID}-${id}`;

export const ACCENTS = ["mauve", "teal", "peach", "green"] as const;
export const LOOKS = ["lava", "dungeon", "deep", "storm", "glade"] as const;

export const soundscapeSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    title: z.string().min(1),
    description: z.string().min(1),
    accent: z.enum(ACCENTS),
    /**
     * What its card shows, and the whole website while it plays. The lava
     * lamp stands in until a Soundscape has a look of its own.
     */
    look: z.enum(LOOKS).default("lava"),
    /** The space everything sounds in. */
    room: z.object({
      /** Seconds of reverb tail. */
      decay: z.number().positive(),
      /** 0..1: how much of the sound is reverb. */
      wet: z.number().min(0).max(1),
    }),
    beds: z.array(bed),
    events: z.array(event),
    /** Quiet music under the Beds and Events, with one slider of its own. */
    music: z
      .object({ level: slider.level, parts: z.array(part).min(1) })
      .optional(),
  })
  .refine(
    (s) => {
      const ids = [
        MUSIC_ID,
        ...[...s.beds, ...s.events].map((sound) => sound.id),
        ...(s.music?.parts.map(partId) ?? []),
      ];
      return new Set(ids).size === ids.length;
    },
    {
      message:
        "Bed, Event and Part ids must be unique within a Soundscape, and none may be `music`",
    },
  );

export type Soundscape = z.infer<typeof soundscapeSchema>;
export type SoundscapeInput = z.input<typeof soundscapeSchema>;
export type Bed = Soundscape["beds"][number];
/** An Event; named so it doesn't shadow the DOM's `Event`. */
export type SoundEvent = Soundscape["events"][number];
export type Variation = SoundEvent["variations"][number];
export type Music = NonNullable<Soundscape["music"]>;
export type BedSynth = z.infer<typeof bedSynth>;
export type EventSynth = z.infer<typeof eventSynth>;
export type Accent = (typeof ACCENTS)[number];
export type Look = (typeof LOOKS)[number];

/** A Bed's or Event's sound kind, for code that handles both. */
export function isFile(sound: object): sound is { file: string } {
  return "file" in sound;
}

/**
 * Everything the listener can turn up or down, and where each starts: every
 * Bed and Event, and the Music as one.
 */
export function sliders({
  beds,
  events,
  music,
}: Pick<Soundscape, "beds" | "events" | "music">): Pick<Bed, "id" | "level">[] {
  return [
    ...[...beds, ...events].map(({ id, level }) => ({ id, level })),
    ...(music ? [{ id: MUSIC_ID, level: music.level }] : []),
  ];
}

/**
 * A Soundscape's Parts as Events, which is how they are scheduled and played.
 * Each has its `partId`, and the Music's level.
 */
export function partEvents({ music }: Pick<Soundscape, "music">): SoundEvent[] {
  if (!music) return [];
  return music.parts.map(({ phrases, ...part }) => ({
    ...part,
    id: partId(part),
    level: music.level,
    variations: phrases,
  }));
}
