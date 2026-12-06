# Umbra

Endless, themed ambient Soundscapes ("Wizard in a Dungeon", "Lovecraftian Dredge") that play entirely in the browser. No backend and no third-party requests.

- Spec: [`docs/spec.md`](docs/spec.md)
- Vocabulary: [`GLOSSARY.md`](GLOSSARY.md)

| Setting             | Value                                         |
| ------------------- | --------------------------------------------- |
| Production hostname | `umbra.ayydany.com`                           |
| Hosting             | Cloudflare Worker, static assets only         |
| Stack               | React Router (pre-built), Tailwind, Web Audio |

## Develop

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # format, lint, typecheck, tests, deploy dry run
```

## Add a Soundscape

1. Add a data file in `src/data/soundscapes/` and list it in `index.ts`.
2. Give it 4–8 Beds and Events in total. Each makes its sound from a Synth or from audio files.
3. `pnpm test` checks the data, that each audio file exists, and that each one is credited.

## Add recordings

1. Put raw downloads (CC0 or CC-BY) in `audio-src/<soundscape>/`. That folder is git-ignored.
2. Run `pnpm prepare-audio` (needs ffmpeg). It trims and loudness-normalizes the files and writes stereo Opus/WebM to `public/audio/<soundscape>/`, then checks the 5 MB budget.
3. Credit each file in `src/data/credits.json`.
4. Name the file in the Soundscape, for example `{ file: "dungeon/drip-1.webm" }`.

## Deploy

```sh
pnpm deploy
```
