import { AudioFiles } from "@/lib/audio/audio-files";
import type { Voice } from "@/lib/audio/bed-synths";
import { levelToGain } from "@/lib/audio/gain";
import { createOutput } from "@/lib/audio/output";
import type { Roll } from "@/lib/audio/schedule";
import { Session } from "@/lib/audio/session";
import type { Soundscape } from "@/types/soundscape";

import { fileOf, type Playable } from "./catalog";

/**
 * What surrounds the sound: nothing, its Soundscape's reverb, or the whole
 * Soundscape playing.
 */
export const SETTINGS = ["dry", "room", "full"] as const;
export type Setting = (typeof SETTINGS)[number];

/** Seconds to start or stop what surrounds the sound. */
const FADE = 0.3;
/** Seconds to cut a sound short when another replaces it. */
const CUT = 0.1;

/**
 * The Soundscape to run around `playable`: everything else in it, or nothing
 * else, plus the sound itself to play by hand.
 */
export function stage(
  soundscape: Soundscape,
  playable: Playable,
  setting: Setting,
): Soundscape {
  const { id } = playable.kind === "bed" ? playable.bed : playable.event;
  const others = <T extends { id: string }>(sounds: readonly T[]) =>
    setting === "full" ? sounds.filter((sound) => sound.id !== id) : [];
  const beds = others(soundscape.beds);
  const events = others(soundscape.events);
  return {
    ...soundscape,
    room: setting === "dry" ? { ...soundscape.room, wet: 0 } : soundscape.room,
    beds: playable.kind === "bed" ? [...beds, playable.bed] : beds,
    events: playable.kind === "event" ? [...events, playable.event] : events,
  };
}

/**
 * Plays one version of one sound at a time, on demand, through the same
 * Session and output as the site. What surrounds it keeps running while
 * versions are swapped, so nothing else changes between them.
 */
export class Auditioner {
  private readonly files: AudioFiles;
  private readonly master: GainNode;
  private session: { key: string; session: Session } | undefined;
  private voice: Voice | undefined;
  /** Counts requests, so a slow load can't play over a newer one. */
  private request = 0;

  constructor(private readonly ctx: AudioContext) {
    this.files = new AudioFiles(ctx);
    this.master = ctx.createGain();
    this.master.connect(createOutput(ctx, ctx.destination));
  }

  setMasterLevel(level: number) {
    this.master.gain.value = levelToGain(level);
  }

  /**
   * Plays `playable` now, cutting short whatever it replaces. Resolves once
   * it starts, with the seconds it lasts (Infinity for a Bed), or undefined
   * if another request overtook it.
   */
  async play(
    soundscape: Soundscape,
    playable: Playable,
    setting: Setting,
    roll: Roll,
  ): Promise<number | undefined> {
    const request = ++this.request;
    const file = fileOf(playable);
    const [buffer] = await Promise.all([
      file ? this.files.load(file) : undefined,
      this.ctx.resume(),
    ]);
    if (request !== this.request) return undefined;

    const now = this.ctx.currentTime;
    this.voice?.stop(now + CUT);
    const session = this.surround(soundscape, playable, setting);
    if (playable.kind === "bed") {
      this.voice = session.playBed(playable.bed);
      return Infinity;
    }
    const { event } = playable;
    const start = now + 0.03;
    const voice = session.playVariation(
      event.id,
      event.variations[0]!,
      roll,
      start,
      buffer,
    );
    this.voice = voice;
    return voice.end - now;
  }

  stop() {
    this.request++;
    this.voice = undefined;
    this.session?.session.stop(this.ctx.currentTime, FADE);
    this.session = undefined;
  }

  /** Drops a file that has changed on disk. */
  forget(file: string) {
    this.files.forget(file);
  }

  /** The running Session, replaced only if what surrounds the sound changed. */
  private surround(
    soundscape: Soundscape,
    playable: Playable,
    setting: Setting,
  ): Session {
    const { id, level } =
      playable.kind === "bed" ? playable.bed : playable.event;
    const staged = stage(soundscape, playable, setting);
    const key = JSON.stringify([
      id,
      level,
      staged.slug,
      staged.room,
      [...staged.beds, ...staged.events].filter((sound) => sound.id !== id),
    ]);
    if (this.session?.key === key) return this.session.session;

    const now = this.ctx.currentTime;
    this.session?.session.stop(now, FADE);
    const session = new Session(
      this.ctx,
      staged,
      {},
      this.master,
      this.files,
      id,
    );
    session.start(now, FADE);
    this.session = { key, session };
    return session;
  }
}
