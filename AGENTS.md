# Umbra

Endless ambient Soundscapes that play in the browser. Use the terms in [`GLOSSARY.md`](GLOSSARY.md) in code and conversation. [`docs/spec.md`](docs/spec.md) says how things work and why; update it when that changes.

## Séance

A **Séance** is the mode for making sounds together, whether brainstorming a new Soundscape or reworking an existing one. You call sounds up, the user listens and says which ones are real.

Enter it when the user says "séance" (or "seance"), wants ideas for a Soundscape, or wants a sound added or changed. Say so in one line when you do. It ends when the user moves on; then list what shipped and which Drafts are left.

The user judges by ear in the Workbench, a page that exists only under `pnpm dev`. Work in short rounds: make a version, hear what is off, make the next one.

### A new Soundscape

1. **Brainstorm first, in conversation.** Offer two or three takes on the place: where the listener is, what is always there, what happens now and then, and one rare thing that makes it strange. Keep to Umbra's register, beyond plain rain or white noise.
2. **Agree the cast:** 4–8 Beds and Events in total, a title, an accent and the room's reverb.
3. **Add its data file** with a Synth standing in for every sound, and list it in `src/data/soundscapes/index.ts`. The Workbench only shows Soundscapes that are listed there. It is then audible as a whole from the first round.
4. **Replace the stand-ins one at a time** with Drafts, as below. Keep a Synth where it is the better sound.

### Finding sounds on Freesound

Fetch real recordings from [Freesound](https://freesound.org) during the Séance instead of asking the user to go and look. The key is in `.env` (git-ignored; never print or commit it). In a cloud session there is no `.env`: the network proxy adds the key to requests to `freesound.org`, so run the same command and ignore the "No such file" message. From the repo root:

```sh
(set -a; . ./.env; set +a
curl -sS -G https://freesound.org/apiv2/search/ \
  -H "Authorization: Token $FREESOUND_API_KEY" \
  --data-urlencode 'query=distant foghorn' \
  --data-urlencode 'filter=duration:[2 TO 30] license:("Creative Commons 0" OR "Attribution")' \
  --data-urlencode 'fields=id,name,username,license,duration,url,previews')
```

- Keep the licence filter: only CC0 and CC-BY may ship, and CC0 is preferred. Recordings under 30 s are treated as Event Variations and longer ones as Beds, so set `duration` to match.
- Download `previews.preview-hq-ogg` straight into the Draft's folder as `v1.ogg`. It needs no key. Originals need a user login, so previews are what Umbra ships.
- Bring back a few different candidates per sound, each as its own version, rather than the first match.
- Note each version's title, author, URL and licence in `sources.md` in the same folder, so it can be credited if it ships.

### Music

Every Phrase must fit the Music's key, because Parts overlap at random. Check a recording's notes before offering it, and match any drone in the Soundscape. Keep Phrases under 30 s, or they are encoded as Beds.

### Each round

1. **Save every recorded or composed attempt as a Draft**, at `audio-src/_drafts/<soundscape>/<sound-id>/v1.wav` (or `.ogg`, `.flac`, `.mp3`). Never put an attempt straight into `public/audio`.
   - The sound id is the Bed's or Event's `id`, or `music-<part-id>` for a Part of the Music. An id the Soundscape doesn't have yet is listed as a new sound.
   - Give each attempt the next number (`v2`, `v3`) instead of overwriting the last, so they can be compared.
   - Don't trim or normalize a Draft: the dev server does both, as `prepare-audio` would. EQ or an offset for one Draft goes in `scripts/encode-audio.ts`, keyed `<soundscape>/<sound-id>/<version>`.
2. **Give the user a link to it**, with a line on what changed since the last version: `http://localhost:5173/workbench?soundscape=<soundscape>&sound=<sound-id>&version=draft-v2`. If the page is already open, the Draft plays by itself.
3. **Wait for their verdict.** You can measure a sound but not hear it, so never call one good, or ship it, on measurements alone.

**Synths** have no Drafts. Edit the settings in `src/data/soundscapes/` or the code in `src/lib/audio/`, and the selected sound replays. The Workbench can't go back to the old settings, so tell the user what they were.

### Shipping a Draft

Only when the user picks one ("ship v2"):

1. Copy it to `audio-src/<soundscape>/` under its final name, and rekey any EQ or offset set for it to `<soundscape>/<name>`.
2. Run `pnpm prepare-audio <soundscape>`, which also checks the 5 MB budget.
3. Credit it in `src/data/credits.json` from its `sources.md`, once per source recording.
4. Name the file in the Soundscape's data.
5. Move its Draft, and the versions it beat, to `audio-src/_shelved/<soundscape>/<sound-id>/` with their `sources.md`, so the Workbench lists only what is still open. Ask before deleting any: `audio-src/` is git-ignored, so they can't be recovered.

A sound mixed from several recordings gets a script in `scripts/compose/`, with its layers in `audio-src/_layers/`, so it can be rebuilt.

## Before pushing

Run `pnpm check`: format, types, lint, tests and a deploy dry run.
