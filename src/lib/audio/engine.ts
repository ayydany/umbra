import type { Cue } from "@/types/cue";
import type { Soundscape } from "@/types/soundscape";

import { AudioFiles } from "./audio-files";
import { Fader } from "./fader";
import { levelToGain } from "./gain";
import { createOutput } from "./output";
import { Session } from "./session";

const CROSSFADE = 3;
/** Seconds to come back up from a fade that was called off. */
const FADE_BACK = 1.5;

/**
 * Plays one Soundscape at a time through Web Audio. Switching fades the old
 * one out while the new one fades in. Output goes through an <audio>
 * element so the browser treats it as media: lock-screen controls and
 * background playback then work.
 */
export class Engine {
  private readonly ctx = new AudioContext({ latencyHint: "playback" });
  private readonly master = this.ctx.createGain();
  /** Apart from `master`, so the volume can move during a fade. */
  private readonly fader = new Fader(this.ctx);
  private readonly element = new Audio();
  private current: Session | undefined;
  private masterGain: number;
  private readonly onCue: ((cue: Cue) => void) | undefined;
  private readonly files = new AudioFiles(this.ctx);
  /**
   * Counts plays and pauses. Both wait for things midway, and one that finds
   * a newer command when it wakes up must do nothing more.
   */
  private command = 0;

  /** `onCue` hears of every Event shortly before it plays. */
  constructor(options: { masterLevel: number; onCue?: (cue: Cue) => void }) {
    this.masterGain = levelToGain(options.masterLevel);
    this.onCue = options.onCue;
    const stream = this.ctx.createMediaStreamDestination();
    this.master.connect(this.fader.node);
    this.fader.node.connect(createOutput(this.ctx, stream));
    this.element.srcObject = stream.stream;
  }

  get playingSlug(): string | undefined {
    return this.current?.soundscape.slug;
  }

  /**
   * Must run from a user gesture: browsers block audio otherwise. Returns
   * whether it went ahead: a pause or another play may overtake it.
   */
  async play(
    soundscape: Soundscape,
    levels: Record<string, number>,
  ): Promise<boolean> {
    const command = ++this.command;
    await this.ctx.resume();
    await this.element.play().catch(() => {
      // A pause that overtakes this play also ends up here.
      if (command !== this.command) return;
      // Without the element (some browsers refuse a MediaStream source),
      // play straight to the speakers instead.
      this.fader.node.disconnect();
      this.fader.node.connect(createOutput(this.ctx, this.ctx.destination));
    });
    if (command !== this.command) return false;

    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.masterGain, now, 0.1);
    if (this.current?.soundscape.slug === soundscape.slug) return true;
    // Whatever stopped last may have been faded out first.
    if (!this.current) this.fader.fadeTo(1, 0);
    this.current?.stop(now, CROSSFADE);
    this.current = new Session(
      this.ctx,
      soundscape,
      levels,
      this.master,
      this.files,
      { onCue: this.onCue },
    );
    this.current.start(now, CROSSFADE);
    return true;
  }

  async pause() {
    const command = ++this.command;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.08);
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (command !== this.command) return;
    this.element.pause();
    await this.ctx.suspend();
  }

  /** Fades everything to silence over `seconds`. It keeps running, unheard. */
  fadeOut(seconds: number) {
    this.fader.fadeTo(0, seconds);
  }

  /** Calls off a `fadeOut`, bringing the sound back up from where it got to. */
  fadeBackIn() {
    this.fader.fadeTo(1, FADE_BACK);
  }

  async stop() {
    this.current?.stop(this.ctx.currentTime, 0.2);
    this.current = undefined;
    await this.pause();
  }

  setMasterLevel(level: number) {
    this.masterGain = levelToGain(level);
    this.master.gain.setTargetAtTime(
      this.masterGain,
      this.ctx.currentTime,
      0.05,
    );
  }

  setLevel(soundId: string, level: number) {
    this.current?.setLevel(soundId, level);
  }
}
