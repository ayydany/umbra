<h1><img src="docs/images/banner.webp" alt="Umbra" width="100%"></h1>

Endless, themed ambient Soundscapes that play entirely in your browser: a wizard working in a dungeon, a boat dredging black water above something vast, an alchemist's tower in a storm. They go beyond plain rain or white noise, and none of them loops the same way twice.

There's no backend, no account and no third-party requests. The pages are pre-built and served as static files.

![The home page: four Soundscapes, each seen through a doorway of its own](docs/images/home.webp)

|                                                                  |                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------- |
| ![Wizard in a Dungeon, playing](docs/images/dungeon.webp)        | ![Lovecraftian Dredge, playing](docs/images/dredge.webp) |
| ![Alchemist's Tower in a Storm, playing](docs/images/tower.webp) | ![The Wayfarer's Glade, playing](docs/images/glade.webp) |

| Setting             | Value                                         |
| ------------------- | --------------------------------------------- |
| Production hostname | `umbra.ayydany.com`                           |
| Hosting             | Cloudflare Worker, static assets only         |
| Stack               | React Router (pre-built), Tailwind, Web Audio |
| Browsers            | Current Chrome, Firefox and Safari (17.4+)    |

- Spec: [`docs/spec.md`](docs/spec.md)
- Vocabulary: [`GLOSSARY.md`](GLOSSARY.md). Read this first: the code uses these terms throughout.

## What it does

- **Soundscapes** are made of **Beds**, which play continuously, and **Events**, which recur at random moments with a different loudness, pitch and stereo position each time.
- Most sounds are synthesized live with Web Audio (drips, creaks, thunder, chanting, lapping water and more), so nothing repeats exactly. Recorded files can be mixed in too.
- A Soundscape can have quiet **Music**, built from short Phrases that overlap differently every time. It has its own slider.
- One slider per Bed and Event. Your **Mix** is saved in the browser, with a reset.
- Master volume, a sleep timer that fades out, and lock-screen and media-key controls.
- Each Soundscape has a **Look**, a moving picture with its own colours and lettering. It covers the whole website while the Soundscape plays. The rest of the time, light and dark themes (Catppuccin Latte and Mocha) follow your device.

## Requirements

- Node 22.18+ and pnpm 12
- ffmpeg, only for preparing recorded audio

## Develop

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # format, lint, typecheck, tests, deploy dry run
```

## Layout

```
src/
├── app/            routes and the root layout
├── components/     shared UI (header, footer, controls) and the Looks
├── data/           the Soundscapes and audio credits, as data
├── features/player the player: state, Mix storage, controls
├── features/workbench auditioning sounds in development
├── lib/audio/      the Web Audio engine, Synths and Event scheduler
├── lib/mix.ts      saving and loading a Mix
└── types/          the Soundscape schema (zod)
scripts/            prepare-audio, the Workbench's dev server plugin
docs/               spec, and the pictures in this README
```

## Add a Soundscape

1. Add a data file in `src/data/soundscapes/` and list it in `index.ts`.
2. Give it 4–8 Beds and Events in total. Each makes its sound from a Synth or from audio files. The Synths are listed in `src/types/soundscape.ts`.
3. It gets a lava lamp in its accent until you draw it a Look in `src/components/look/looks/`. The spec says what a Look needs.
4. `pnpm test` checks the data, that each audio file exists, and that each one is credited.

## Work on a sound

`pnpm dev`, then follow the Workbench link in the header (it only shows in development). It plays any Bed, Event or Synth on demand: dry, in its room, or in the full Soundscape.

1. Save a Draft as `audio-src/_drafts/<soundscape>/<sound-id>/v1.wav` (then `v2.wav`, and so on). It gets the same treatment as `prepare-audio` and plays by itself, once you have clicked something on the page.
2. Compare versions with the number keys. Space replays and Esc stops.
3. Edit a Synth's settings, its code or a file's EQ, and the selected sound replays.
4. To ship a Draft, move it to `audio-src/<soundscape>/` under its final name, along with any EQ set for it in `scripts/encode-audio.ts`, and follow the steps below.

## Add recordings

1. Put raw downloads (CC0 or CC-BY) in `audio-src/<soundscape>/`. That folder is git-ignored.
2. Run `pnpm prepare-audio`. It trims and loudness-normalizes the files and writes stereo Opus/WebM to `public/audio/<soundscape>/`, then checks the 5 MB budget.
3. Credit each file in `src/data/credits.json`. The credits page is built from it.
4. Name the file in the Soundscape, for example `{ file: "dungeon/drip-1.webm" }`.

## CI and releases

- **CI** (`.github/workflows/ci.yml`) runs `pnpm check` on every push to every branch.
- **Release** (`.github/workflows/release.yml`) is how Umbra reaches production. Run it from the Actions tab on `main` and pick patch, minor or major. It runs `pnpm check`, deploys to Cloudflare, then tags `vX.Y.Z` and publishes a GitHub release listing the pull requests merged since the last one.
- The deploy uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, stored as secrets in the `production` environment, which only `main` can use.

To deploy by hand from your machine (Wrangler logged in): `pnpm run deploy`.

## Support

If this helped you out, a coffee is always appreciated.

<a href="https://www.buymeacoffee.com/ayydany"><img src="https://raw.githubusercontent.com/ayydany/ayydany/main/assets/buy-me-a-coffee.svg" alt="Buy Me a Coffee" width="140" align="middle"></a> <a href="https://ko-fi.com/ayydany"><img src="https://storage.ko-fi.com/cdn/kofi5.png?v=6" alt="Buy Me a Coffee at ko-fi.com" width="140" align="middle"></a>

## License

The code is under the [MIT License](LICENSE). The recordings in `public/audio/` come from Freesound and keep their own licenses (CC0 or CC-BY), listed with their authors in [`src/data/credits.json`](src/data/credits.json). The fonts are under the [SIL Open Font License](https://openfontlicense.org).
