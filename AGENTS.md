# Umbra

Endless ambient Soundscapes that play in the browser. Use the terms in [`GLOSSARY.md`](GLOSSARY.md) in code and conversation. [`docs/spec.md`](docs/spec.md) says how things work and why; update it when that changes.

## Working on sounds

Sounds are judged by ear, by the user, in the Workbench: a page that exists only under `pnpm dev`. You make a version, they listen and say what is off, you make the next one.

1. **Save every recorded or composed attempt as a Draft**, at `audio-src/_drafts/<soundscape>/<sound-id>/v1.wav`. Never put an attempt straight into `public/audio`.
   - The sound id is the Bed's or Event's `id`. An id the Soundscape doesn't have yet is listed as a new sound.
   - Give each attempt the next number (`v2`, `v3`) instead of overwriting the last, so they can be compared.
   - Don't trim or normalize a Draft: the dev server does both, as `prepare-audio` would. EQ or an offset for one Draft goes in `scripts/encode-audio.ts`, keyed `<soundscape>/<sound-id>/<version>`.
2. **Give the user a link to it**, with a line on what changed since the last version: `http://localhost:5173/workbench?soundscape=<soundscape>&sound=<sound-id>&version=draft-v2`. If the page is already open, the Draft plays by itself.
3. **Wait for their verdict.** You can measure a sound but not hear it, so never call one good, or ship it, on measurements alone.

**Synths** have no Drafts. Edit the settings in `src/data/soundscapes/` or the code in `src/lib/audio/`, and the selected sound replays. The Workbench can't go back to the old settings, so tell the user what they were.

### Shipping a Draft

Only when the user picks one ("ship v2"):

1. Copy it to `audio-src/<soundscape>/` under its final name, and rekey any EQ or offset set for it to `<soundscape>/<name>`.
2. Run `pnpm prepare-audio <soundscape>`, which also checks the 5 MB budget.
3. Credit it in `src/data/credits.json`, once per source recording. Only CC0 and CC-BY are allowed.
4. Name the file in the Soundscape's data.
5. Ask before deleting the leftover Drafts. `audio-src/` is git-ignored, so they can't be recovered.

A sound mixed from several recordings gets a script in `scripts/compose/`, with its layers in `audio-src/_layers/`, so it can be rebuilt.

## Before pushing

Run `pnpm check`: format, types, lint, tests and a deploy dry run.
