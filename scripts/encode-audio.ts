/**
 * Encodes one raw recording the way the site serves it: trimmed, shaped,
 * normalized (Events by peak, Beds by loudness), and written as stereo Opus
 * in WebM (decoded by every current browser, Safari from 17.4).
 * `prepare-audio` uses it for shipped files and the Workbench for Drafts, so
 * a Draft sounds as it would once shipped. Needs ffmpeg on the PATH.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

const INPUT = /\.(wav|flac|mp3|ogg|aiff|m4a)$/i;

/** Whether a file name is a raw recording this can encode. */
export function isRecording(name: string): boolean {
  return INPUT.test(name);
}

/**
 * Files shorter than this are Event Variations; longer ones are Beds.
 * Events are peak-normalized like the event Synths, so an Event's dB range
 * means the same whatever makes the sound. Beds are loudness-normalized and
 * capped in length to keep within the budget; the engine crossfades their
 * loop seam when it loads them.
 */
export const EVENT_MAX_SECONDS = 30;
const BED_MAX_SECONDS = 90;
/** Integrated loudness for Beds; a Soundscape's dB settings balance it. */
const BED_LOUDNESS = "loudnorm=I=-18:TP=-1.5:LRA=11";
/** Event Synths are calibrated to peak here (see `event-synths.ts`). */
const EVENT_PEAK_DB = -3;
/**
 * Removes deep rumble. Loudness normalization barely counts it, so a
 * recording full of it comes out far too loud. Normalizing after the cut
 * makes what is left louder instead, so lower the Bed's `gain` to match.
 */
const RUMBLE_CUT = "highpass=f=90:p=2,highpass=f=90:p=2";
/**
 * Tone shaping for particular files, applied after trimming and before
 * normalizing. Keyed `<soundscape>/<name>` without the extension, or
 * `<soundscape>/<sound-id>/<version>` for a Draft. Kept here rather than
 * baked into the download so it stays reproducible and easy to retune.
 */
const EQ: Record<string, string> = {
  "wizard-in-a-dungeon/dungeon-air": RUMBLE_CUT,
  // Softens the gurgle right by the hull, keeping the surface sound.
  "lovecraftian-dredge/water": "highshelf=f=2500:g=-6",
  // Also takes the edge off the crackle so the torch sits back in the room.
  "wizard-in-a-dungeon/torch": `${RUMBLE_CUT},lowpass=f=3000,highshelf=f=1500:g=-6`,
  // Far off across the clearing: the highs fall away with distance.
  "the-wayfarers-glade/brook": "lowpass=f=2000:p=1,highshelf=f=1000:g=-4",
  // A steady loop as recorded: the fades make it a Phrase that melts away.
  "wizard-in-a-dungeon/pad-1":
    "afade=t=in:d=4:curve=qsin,afade=t=out:st=10:d=6:curve=qsin",
  // Gusts swell in rather than arrive: the recordings start abruptly.
  "the-wayfarers-glade/gust-1": "afade=t=in:d=3:curve=qsin",
  "the-wayfarers-glade/gust-2": "afade=t=in:d=3:curve=qsin",
};

/**
 * dB to sit particular Event files below the usual peak, keyed like `EQ`.
 * For a Variation that must stay quieter than the others it shares an Event
 * (and so a slider and a dB range) with.
 */
const OFFSET_DB: Record<string, number> = {
  // Gusts share a slider with the wind chimes but should only just be heard.
  "the-wayfarers-glade/gust-1": -16,
  "the-wayfarers-glade/gust-2": -16,
};

/** Drop leading and trailing silence below -60 dB. */
const TRIM =
  "silenceremove=start_periods=1:start_threshold=-60dB," +
  "areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse";

/** What is set for `key` in particular; it changes when a retune would. */
export function tuning(key: string): string {
  return JSON.stringify([EQ[key], OFFSET_DB[key]]);
}

export async function duration(file: string): Promise<number> {
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  return Number(stdout);
}

/** The loudest sample after trimming and `post`, in dBFS. */
async function peak(file: string, post: string): Promise<number> {
  // ffmpeg reports the measurement on stderr.
  const { stderr } = await run("ffmpeg", [
    "-hide_banner",
    "-i",
    file,
    "-af",
    `${TRIM}${post},volumedetect`,
    "-f",
    "null",
    "-",
  ]);
  const match = /max_volume: (-?[\d.]+) dB/.exec(stderr);
  if (!match) throw new Error(`${file}: could not measure peak`);
  return Number(match[1]);
}

async function filters(file: string, key: string): Promise<string> {
  // After trimming, so a fade-in isn't cut away as leading silence.
  const post = EQ[key] ? `,${EQ[key]}` : "";
  if ((await duration(file)) < EVENT_MAX_SECONDS) {
    const gain =
      EVENT_PEAK_DB + (OFFSET_DB[key] ?? 0) - (await peak(file, post));
    return `${TRIM}${post},volume=${gain.toFixed(2)}dB`;
  }
  return `${TRIM}${post},atrim=0:${BED_MAX_SECONDS},${BED_LOUDNESS}`;
}

/** Encodes `input` to `output`, with the EQ and offset set for `key`. */
export async function encode(input: string, output: string, key: string) {
  await run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    input,
    "-af",
    await filters(input, key),
    "-ac",
    "2",
    "-ar",
    "48000",
    "-c:a",
    "libopus",
    "-b:a",
    "96k",
    "-f",
    "webm",
    output,
  ]);
}
