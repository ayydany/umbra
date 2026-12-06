/**
 * Turns raw downloads in `audio-src/<soundscape>/` into the files the site
 * serves from `public/audio/<soundscape>/`: trimmed, normalized (Events by
 * peak, Beds by loudness), and encoded as stereo Opus in WebM (decoded by
 * every current browser, Safari from 17.4). Then checks each Soundscape's
 * 5 MB budget.
 *
 * A file whose prepared copy is newer than its download is skipped: encoding
 * isn't byte-for-byte repeatable, so re-encoding would churn committed audio.
 *
 * Usage: pnpm prepare-audio [--force] [soundscape-dir ...]
 * Needs ffmpeg on the PATH. `audio-src/` is git-ignored: only the prepared
 * files are committed, each credited in `src/data/credits.json`.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";

const SOURCE = "audio-src";
const TARGET = "public/audio";
const BUDGET = 5 * 1024 * 1024;
const INPUT = new Set([".wav", ".flac", ".mp3", ".ogg", ".aiff", ".m4a"]);

/**
 * Files shorter than this are Event Variations; longer ones are Beds.
 * Events are peak-normalized like the event Synths, so an Event's dB range
 * means the same whatever makes the sound. Beds are loudness-normalized and
 * capped in length to keep within the budget; the engine crossfades their
 * loop seam when it loads them.
 */
const EVENT_MAX_SECONDS = 30;
const BED_MAX_SECONDS = 90;
/** Integrated loudness for Beds; a Soundscape's dB settings balance it. */
const BED_LOUDNESS = "loudnorm=I=-18:TP=-1.5:LRA=11";
/** Event Synths are calibrated to peak here (see `event-synths.ts`). */
const EVENT_PEAK_DB = -3;
/**
 * Tone shaping for particular files, keyed `<soundscape>/<name>` without the
 * extension, applied after trimming and before normalizing. Kept here rather than baked into the
 * download so it stays reproducible and easy to retune.
 */
const EQ: Record<string, string> = {
  // Softens the gurgle right by the hull, keeping the surface sound.
  "lovecraftian-dredge/water": "highshelf=f=2500:g=-6",
  // Takes the edge off the crackle so the torch sits back in the room.
  "wizard-in-a-dungeon/torch": "lowpass=f=3000,highshelf=f=1500:g=-6",
  // Far off across the clearing: the highs fall away with distance.
  "the-wayfarers-glade/brook": "lowpass=f=2000:p=1,highshelf=f=1000:g=-4",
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

function outputName(input: string): string {
  return `${basename(input, extname(input))
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")}.webm`;
}

function duration(file: string): number {
  return Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]).toString(),
  );
}

/** The loudest sample after trimming and `post`, in dBFS. */
function peak(file: string, post: string): number {
  // ffmpeg reports the measurement on stderr.
  const log = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      file,
      "-af",
      `${TRIM}${post},volumedetect`,
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  ).stderr;
  const match = /max_volume: (-?[\d.]+) dB/.exec(log);
  if (!match) throw new Error(`${file}: could not measure peak`);
  return Number(match[1]);
}

function filters(file: string): string {
  const key = relative(SOURCE, file).replace(/\.[^.]+$/, "");
  // After trimming, so a fade-in isn't cut away as leading silence.
  const post = EQ[key] ? `,${EQ[key]}` : "";
  if (duration(file) < EVENT_MAX_SECONDS) {
    const gain = EVENT_PEAK_DB + (OFFSET_DB[key] ?? 0) - peak(file, post);
    return `${TRIM}${post},volume=${gain.toFixed(2)}dB`;
  }
  return `${TRIM}${post},atrim=0:${BED_MAX_SECONDS},${BED_LOUDNESS}`;
}

function upToDate(input: string, output: string): boolean {
  return (
    existsSync(output) && statSync(output).mtimeMs >= statSync(input).mtimeMs
  );
}

function prepare(dir: string, force: boolean) {
  const from = join(SOURCE, dir);
  const to = join(TARGET, dir);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) {
    if (!INPUT.has(extname(file).toLowerCase())) continue;
    const out = join(to, outputName(file));
    if (!force && upToDate(join(from, file), out)) continue;
    execFileSync(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        join(from, file),
        "-af",
        filters(join(from, file)),
        "-ac",
        "2",
        "-ar",
        "48000",
        "-c:a",
        "libopus",
        "-b:a",
        "96k",
        out,
      ],
      { stdio: "inherit" },
    );
    console.log(`${join(from, file)} -> ${out}`);
  }
}

function size(dir: string): number {
  return readdirSync(dir).reduce(
    (total, file) => total + statSync(join(dir, file)).size,
    0,
  );
}

function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const dirs = args.filter((arg) => arg !== "--force");
  const all = readdirSync(SOURCE, { withFileTypes: true })
    // `_`-prefixed folders hold ingredients for composed sounds, not a Soundscape.
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .map((entry) => entry.name);
  for (const dir of dirs.length ? dirs : all) prepare(dir, force);

  let over = false;
  for (const dir of readdirSync(TARGET, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const bytes = size(join(TARGET, dir.name));
    const mb = (bytes / 1024 / 1024).toFixed(2);
    console.log(`${dir.name}: ${mb} MB of 5 MB`);
    if (bytes > BUDGET) over = true;
  }
  if (over) {
    console.error("A Soundscape is over its 5 MB budget.");
    process.exit(1);
  }
}

if (import.meta.main) main();
