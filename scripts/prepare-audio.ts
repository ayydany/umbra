/**
 * Turns raw downloads in `audio-src/<soundscape>/` into the files the site
 * serves from `public/audio/<soundscape>/`, encoded by `encode-audio.ts`,
 * where per-file EQ and offsets live. Then checks each Soundscape's 5 MB
 * budget.
 *
 * A file whose prepared copy is newer than its download is skipped: encoding
 * isn't byte-for-byte repeatable, so re-encoding would churn committed audio.
 *
 * Usage: pnpm prepare-audio [--force] [soundscape-dir ...]
 * Needs ffmpeg on the PATH. `audio-src/` is git-ignored: only the prepared
 * files are committed, each credited in `src/data/credits.json`.
 */
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";

import { encode, isRecording } from "./encode-audio.ts";

const SOURCE = "audio-src";
const TARGET = "public/audio";
const BUDGET = 5 * 1024 * 1024;

function outputName(input: string): string {
  return `${basename(input, extname(input))
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")}.webm`;
}

function upToDate(input: string, output: string): boolean {
  return (
    existsSync(output) && statSync(output).mtimeMs >= statSync(input).mtimeMs
  );
}

async function prepare(dir: string, force: boolean) {
  const from = join(SOURCE, dir);
  const to = join(TARGET, dir);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) {
    if (!isRecording(file)) continue;
    const input = join(from, file);
    const output = join(to, outputName(file));
    if (!force && upToDate(input, output)) continue;
    await encode(input, output, `${dir}/${basename(file, extname(file))}`);
    console.log(`${input} -> ${output}`);
  }
}

function size(dir: string): number {
  return readdirSync(dir).reduce(
    (total, file) => total + statSync(join(dir, file)).size,
    0,
  );
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const dirs = args.filter((arg) => arg !== "--force");
  const all = readdirSync(SOURCE, { withFileTypes: true })
    // `_`-prefixed folders hold ingredients for composed sounds, not a Soundscape.
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .map((entry) => entry.name);
  for (const dir of dirs.length ? dirs : all) await prepare(dir, force);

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

if (import.meta.main) await main();
