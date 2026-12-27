# Umbra: v1 spec

Umbra is a website that plays endless, themed ambient **Soundscapes** ("Wizard in a Dungeon", "Lovecraftian Dredge") instead of plain rain or white noise. Terms in bold are defined in [`GLOSSARY.md`](../GLOSSARY.md).

## Constraints

- **Client only.** No backend, no API calls, no accounts, no analytics. The site makes zero requests to third parties: fonts and audio come with the site.
- **Public**, at `umbra.ayydany.com`, deployed like wayfinder.

## Stack and deploy

Mirror wayfinder:

- React Router with `ssr: false`, every page pre-built at build time.
- Tailwind v4, TypeScript, pnpm, zod.
- A Cloudflare Worker that serves static assets only (`assets.directory: ./build/client`), with `umbra.ayydany.com` as its custom domain.
- A `check` script: prettier, eslint, typecheck, vitest, and `wrangler deploy --dry-run`.
- Copy from kinpool/wayfinder rather than sharing a package: the Catppuccin CSS tokens, `site-header`, `site-footer`, `button`.

## Domain model

- A **Soundscape** is pure data: a typed TypeScript module validated with zod. Adding one means adding data, not engine code.
- It contains **Beds** (play continuously) and **Events** (recur at random moments).
- Each Bed and Event makes its sound either from audio files or from a **Synth** picked from a small built-in set (v1: drone, filtered noise, rumble; extend as Soundscapes need).
- An **Event** holds one or more **Variations**, and one is picked at random each time it plays. Each Event also has:
  - a minimum and maximum gap; the next gap is picked at random between them;
  - ranges for loudness, pitch and stereo position, from which each playback picks at random.
- A Soundscape can have **Music**: one or more **Parts**, each with several **Phrases**. A Phrase is an audio file or a Synth, like a Variation.
  - Parts recur independently at random gaps, so their Phrases overlap differently every time and the Music never loops. All Parts share one key, which must also suit any drone in the Soundscape.
  - Gaps are often shorter than the Phrases, so one melts into the next. A Part never plays the same Phrase twice running.
- Each Soundscape has a slug, a title, a short description and a Catppuccin accent.

## Audio engine

- The browser's built-in Web Audio API, with no audio library (decided "for now"; revisit if synthesis needs grow).
- Bed audio files loop seamlessly. Synth Beds run continuously.
- Each Synth is calibrated (measured by rendering offline) so an Event peaks near -3 dBFS before its dB range applies. A Soundscape's dB settings therefore mean the same thing whatever makes the sound.
- Output: master volume, then makeup gain and a limiter, then an `<audio>` element (so lock-screen controls and background playback work), falling back to the speakers directly.
- The Event scheduler runs off the audio clock, picks the next gap within min/max, picks a Variation, and applies random loudness, pitch and stereo position.
- The Music plays in the Soundscape's room. Its first Part comes in 2 s after the start, and a Phrase whose file loads late is played late rather than skipped.
- **One Soundscape at a time.** Switching fades the old one out and the new one in over about 3 s.
- Audio starts only after a user gesture. Direct links open with a big play button rather than autoplaying.

## Listening controls

- Play/pause and master volume.
- One slider per Bed and per Event, for loudness only. An Event at zero is silent; how often it happens never changes. About 4–8 sliders per Soundscape.
- Music has one slider, next to the master volume and outside the 4–8. It is on by default, set by ear to sit level with the Beds, and zero turns it off.
- **Mix**: slider positions are saved per Soundscape in localStorage, with "reset to default" for its Beds and Events.
- Volume and Music each show a Reset of their own once moved. The Mix's reset leaves the Music alone, so turning it off lasts.
- Sleep timer: stops the sound after 15, 30, 45, 60 or 90 minutes, with the last 20 seconds a fade.
  - It says when the sound will stop, as a clock time, and how long is left. Screen readers hear the stop time when it changes, but not the countdown.
  - "+15 min" puts the end back. The marked length is the timer's whole length, so 15 with 15 added marks 30, and a length that isn't on offer marks nothing.
  - Cancelling, adding time or playing anything during the fade calls it off, and the volume comes back up. Playing something before the fade leaves the timer running.
  - Pausing doesn't stop the countdown. If it ends while paused, the player simply stops.
- Media Session API: lock-screen and media-key play/pause, with the Soundscape's title.

## Pages

- `/`: a grid of Soundscape cards, each a dark card with a gradient in that Soundscape's accent.
- `/s/<slug>`: the player for one Soundscape, pre-built.
- `/credits`: attribution, built from `credits.json`.

## Look

- Catppuccin tokens as in wayfinder: Latte for light, Mocha for dark, following the device setting, with no picker.
- Outfit font, bundled with the site (`@fontsource-variable/outfit`).
- Each Soundscape's accent colours its card gradient and sliders.
- Each Soundscape picks a moving backdrop for its cards: `lava` (lava-lamp blobs, the default) or `water` (rolling swells with glints of light). Each card starts at a random point in its cycle. Motion stops for listeners who ask for reduced motion.

## v1 Soundscapes

| Soundscape                   | Accent | Idea                                                                                                                              |
| ---------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Wizard in a Dungeon          | mauve  | Stone room, dripping water, torch crackle, distant chanting, page turns, the odd far-off roar, with slow pads and a sparse zither |
| Lovecraftian Dredge          | teal   | Boat on black water, hull creaks, rope and chain, lapping waves, something vast moving underneath                                 |
| Alchemist's Tower in a Storm | peach  | Rain and wind on the tower, a bubbling flask, a crackling hearth, thunder, glass clinks                                           |
| The Wayfarer's Glade         | green  | A sunlit spring in an enchanted forest where travellers rest: birdsong, a brook, sprites, wind chimes, a lute                     |

## Audio assets

- Sources: Freesound and similar. CC0 preferred; CC-BY allowed with attribution.
- `credits.json` holds each file's source URL, author and licence, and drives `/credits`.
- `scripts/prepare-audio` (through `scripts/encode-audio`) uses ffmpeg to bring raw downloads to a consistent loudness, trim them, encode them, and check the budget.
- Budget: ≤ 5 MB per Soundscape. Final files are committed to the repo; raw originals are not.
- Format: stereo Opus in WebM at 96 kb/s. Safari decodes it consistently from 17.4; some versions refuse more than two channels, so files are always stereo.
- v1 shipped with every sound synthesized. Recordings are now being added per Soundscape, starting with Wizard in a Dungeon.
- `prepare-audio` treats files under 30 s as Event Variations and peak-normalizes them to -3 dBFS, like the event Synths. Longer files are Beds: loudness-normalized and cut to 90 s. The engine crossfades a recorded Bed's loop seam over 2 s when it loads it.

## Workbench

`/workbench` is where sounds are judged by ear while they are made. It exists only under `pnpm dev`: the route and its header link are left out of builds, and the dev server supplies its files.

- **Drafts** live in `audio-src/_drafts/<soundscape>/<sound-id>/<version>.wav` (git-ignored). A sound id the Soundscape doesn't have yet is listed as new, with default settings.
- The dev server encodes a Draft exactly as `prepare-audio` would, so it sounds as it would once shipped. EQ and offsets for one Draft go in `scripts/encode-audio.ts`, keyed `<soundscape>/<sound-id>/<version>`.
- Any version plays on demand: dry, in its Soundscape's room, or with the full Soundscape around it. There the sound's own random plays are silenced, and what surrounds it keeps running while versions are swapped.
- An Event's loudness, pitch and pan can each be random, as on the site, or held low, middle or high. They start held at the middle, so comparisons are fair.
- Music is listed whole, with every Part playing, and by Part, where each Phrase plays on demand. Drafts for a Part go in `music-<part-id>`, such as `music-pads`.
- **Auto-replay:** the page selects and plays a Draft when it is saved, and replays the selected sound when its file, EQ, data or Synth code changes. Browsers need one click on the page first.
- The selection is in the URL, so a link opens on a sound: `/workbench?soundscape=lovecraftian-dredge&sound=it-rises&version=draft-v2`.
- The page never edits the repo. Shipping a Draft means moving it to `audio-src/<soundscape>/`, running `prepare-audio`, and adding its credit and data.

Not included yet: live controls for Synth settings, waveforms, and mixing a composed sound's layers.

## Testing

Vitest:

- Event scheduler with a fake clock: gaps stay within min/max, Variations get picked, a slider at zero means silence.
- Every Soundscape's data file is valid, and every audio file it names exists.
- Saving and loading the Mix.
- The sleep timer with fake timers: its countdown and fade, and, through the player's page and the real engine on a stand-in for Web Audio, that nothing played during a fade is cut off.
- The Workbench's versions, staging and rolls, and that production has no Workbench route.

Real audio output gets checked by ear. No browser tests that drive the page in v1.

## Out of scope for v1

- Mixing several Soundscapes at once.
- Timelines or story arcs within a Soundscape.
- Event frequency controls.
- Installable offline app (PWA).
- Art or animation per Soundscape.
- Theme or accent picker.
