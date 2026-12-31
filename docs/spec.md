# Umbra: v1 spec

Umbra is a website that plays endless, themed ambient **Soundscapes** ("Wizard in a Dungeon", "Lovecraftian Dredge") instead of plain rain or white noise. Terms in bold are defined in [`GLOSSARY.md`](../GLOSSARY.md).

## Constraints

- **Client only.** No backend, no API calls, no accounts, no analytics. The site makes zero requests to third parties: fonts and audio come with the site.
- **Public**, at `umbra.ayydany.com`, deployed like wayfinder.

## Stack and deploy

Mirror wayfinder:

- React Router with `ssr: false`, every page pre-built at build time.
- Tailwind v4, TypeScript, pnpm, zod.
- A Cloudflare Worker that serves static assets only (`assets.directory: ./build/client`), with `umbra.ayydany.com` as its custom domain. `public/_headers` lets browsers keep the files in `assets/` for a year, since their names change with their content.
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
- Each Soundscape has a slug, a title, a short description, a Catppuccin accent and a **Look**.

## Code

Each of these is the one place that knows its subject. Change it there, and test it through what it exports.

- **Levels:** `src/lib/mix.ts` stores the Mix and the volume, and has the hooks that show them. Nothing else touches localStorage.
- **Sliders:** `sliders` in `src/types/soundscape.ts` lists what a listener can turn up or down. The Mix and the audio engine both follow it, so the Music counts as one sound in both.
- **Recurring sounds:** `EventSchedule` in `src/lib/audio/schedule.ts` takes a Soundscape and says what plays when, and through which slider. It is where a Part differs from an Event.
- **Player:** `src/features/player/player.ts` keeps the engine, the saved levels and the sleep timer in step. It has no React in it: `usePlayer` only shows its state.
- **Session:** `src/lib/audio/session.ts` plays one Soundscape, for the site and the Workbench alike.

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
- On the page of what is playing, the controls, footer and right side of the header fade away after 3 s in which the listener does nothing. The picture, the name Umbra, the title, the description and the play button stay.
  - Moving the mouse, tapping, scrolling or pressing a key brings them back. They stay while the mouse rests on them or the keyboard is on one, and whenever the sound is paused.
  - They are only see-through, so screen readers still find them. The tap that brings them back never presses one.
- Media Session API: lock-screen and media-key play/pause, with the Soundscape's title.

## Pages

- `/`: the Soundscapes as portals, each a doorway onto its Look.
- `/s/<slug>`: the player for one Soundscape, pre-built.
- `/credits`: attribution, built from `credits.json`.

## Look

- Catppuccin tokens as in wayfinder: Latte for light, Mocha for dark, following the device setting, with no picker. That is the plain site, when nothing is playing.
- Fonts are bundled with the site, from Fontsource, and all are under the SIL Open Font License. Outfit sets everything but the name in the header, which is in Astloch, and the headings of a Look with lettering of its own.
- Each Soundscape's accent colours its Look and sliders.
- A **Look** is a moving picture and a set of dark colours. The Soundscape's card always wears it, and the whole website wears it while the Soundscape is playing or paused, on every page. When the sound stops, the plain site returns.
- The Look follows what is playing, not which page is open. Switching fades from one to the next over 3 s, like the sound. The site's colours change faster, so text is never hard to read for long.
- On the home page, each card is a portal: the Look seen through a doorway made of what the place is made of. The Dungeon's is cut stone, the Dredge's a brass hatch, the Tower's an oak window frame, and the Glade's a hollow trunk. Hovering or focusing one moves the picture closer.
- On the page of what is playing, the panel opens up: its frame fades away and the site's own picture shows through.
- Every Look is dark, even on a device set to light: they are for sleeping as much as for working, and one version of each is easier to get right.

| Look      | Worn by                      | Picture                                                                      |
| --------- | ---------------------------- | ---------------------------------------------------------------------------- |
| `dungeon` | Wizard in a Dungeon          | Torchlight on vaulted stone, dust in the air, and a ward that comes and goes |
| `deep`    | Lovecraftian Dredge          | A small boat on black water, and now and then something vast beneath it      |
| `storm`   | Alchemist's Tower in a Storm | Rain on the window, a hearth, glassware on the bench, and rare lightning     |
| `glade`   | The Wayfarer's Glade         | Sunlight through leaves, drifting motes, and sprites                         |
| `lava`    | None: the default            | A lava lamp in the accent, until a new Soundscape has a Look of its own      |

- A Look also letters the titles: its Soundscape's on the card and the player, and every page's main heading while the site wears it. Text and controls stay in Outfit, so they are easy to read.
  - The Dungeon's is Pirata One, the Dredge's IM Fell English SC, the Tower's Mystery Quest, and the Glade's Uncial Antiqua.
  - Each Look imports its own font, so its lettering lives in one file. `.look-title` in `look.css` lists what it can set, and one that sets nothing gets Outfit.
- A Look also makes the controls: sliders, scrollbars, panels, their buttons and the play button. The Dungeon's sliders are amethysts in a stone channel, the Dredge's a lantern on a rope, the Tower's a flask on a glass tube, and the Glade's an acorn on a branch. They work the same everywhere, by keyboard too.
  - `src/components/controls/controls.css` holds the browser-specific styling and lists what a Look can set. A Look only sets values, and anything it leaves out gets the plain site's version.
  - Firefox's scrollbar can only take a colour, touch screens keep their own scrollbar, and forced colours bring back the browser's own sliders.
- Looks are drawn in CSS and inline SVG, sized to their container, so one drawing suits a card and a whole window. Each is a pair of files in `src/components/look/looks/`, listed in `look-backdrop.tsx`, `look.css` and `LOOKS` in `src/types/soundscape.ts`.
- They animate only `transform` and `opacity`, which browsers can do without laying out or repainting the page, because they may run for hours on a phone.
- Each starts at a random point in its cycle. Motion stops for listeners who ask for reduced motion, so each Look must also work as a still.
- Some Events have a picture that plays in time with them, on the site's Look only. Most sounds are better left unseen.

  | Event            | Picture                                                                           |
  | ---------------- | --------------------------------------------------------------------------------- |
  | Thunder          | Lightning, brightest just before the thunder: only when it is loud, so near by    |
  | It rises         | The vast shape comes under the boat, opens its eye as the sound breaks, and sinks |
  | Sprites          | The sprite nearest to where the sound comes from winks in and out                 |
  | The grove sings  | The stag made of light, for as long as the singing                                |
  | Distant chanting | The ward brightens, and settles as the echo dies away                             |
  - The engine announces each Event with a **Cue**, up to 2 s ahead, saying when it will be heard, for how long, how loud and from where. It doesn't know about Looks, and a Look only knows the ids of the Events it shows (`useCue` in `src/components/look/cues.ts`).
  - An Event at zero has no Cues, so its picture stays dark: the Mix changes what is seen too.
  - Lightning is at least a minute apart, however often the thunder is near.
  - Pausing holds these pictures still, and they carry on with the sound.
  - Cards have no sound to follow, so there the same pictures come and go on their own. With reduced motion, nothing moves in either.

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
- The controls recede when the listener is idle, and return when they act.
- The site puts on, swaps and takes off a Look with the sound.
- Events are announced as they are played, and one at zero never is. Each picture answers its own Event only.
- Every Soundscape's data file is valid, and every audio file it names exists.
- Saving, loading and resetting the Mix.
- The player, on the real engine and a stand-in for Web Audio: levels are saved and heard together, and only where they are playing.
- The sleep timer with fake timers: its countdown and fade, and, through the player's page and the real engine on a stand-in for Web Audio, that nothing played during a fade is cut off.
- The Workbench's versions, staging and rolls, and that production has no Workbench route.

Real audio output gets checked by ear. No browser tests that drive the page in v1.

## Out of scope for v1

- Mixing several Soundscapes at once.
- Timelines or story arcs within a Soundscape.
- Event frequency controls.
- Installable offline app (PWA).
- Theme or accent picker.
