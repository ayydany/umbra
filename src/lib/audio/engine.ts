import type { Soundscape } from "@/types/soundscape";

import { AudioFiles } from "./audio-files";
import { levelToGain } from "./gain";
import { createOutput } from "./output";
import { Session } from "./session";

const CROSSFADE = 3;

/**
 * Plays one Soundscape at a time through Web Audio. Switching fades the old
 * one out while the new one fades in. Output goes through an <audio>
 * element so the browser treats it as media: lock-screen controls and
 * background playback then work.
 */
export class Engine {
  private readonly ctx = new AudioContext({ latencyHint: "playback" });
  private readonly master = this.ctx.createGain();
  private readonly element = new Audio();
  private current: Session | undefined;
  private masterGain = levelToGain(0.8);
  private readonly files = new AudioFiles(this.ctx);

  constructor() {
    const stream = this.ctx.createMediaStreamDestination();
    this.master.connect(createOutput(this.ctx, stream));
    this.element.srcObject = stream.stream;
  }

  get playingSlug(): string | undefined {
    return this.current?.soundscape.slug;
  }

  /** Must run from a user gesture: browsers block audio otherwise. */
  async play(soundscape: Soundscape, levels: Record<string, number>) {
    await this.resume();
    if (this.current?.soundscape.slug === soundscape.slug) return;
    const now = this.ctx.currentTime;
    this.current?.stop(now, CROSSFADE);
    this.current = new Session(
      this.ctx,
      soundscape,
      levels,
      this.master,
      this.files,
    );
    this.current.start(now, CROSSFADE);
  }

  async resume() {
    await this.ctx.resume();
    await this.element.play().catch(() => {
      // Without the element (some browsers refuse a MediaStream source),
      // play straight to the speakers instead.
      this.master.disconnect();
      this.master.connect(createOutput(this.ctx, this.ctx.destination));
    });
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.masterGain, now, 0.1);
  }

  async pause() {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.08);
    await new Promise((resolve) => setTimeout(resolve, 400));
    this.element.pause();
    await this.ctx.suspend();
  }

  /** Fades everything out over `seconds`, then stops. */
  async fadeOutAndStop(seconds: number) {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + seconds);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    this.stop();
    await this.pause();
  }

  stop() {
    this.current?.stop(this.ctx.currentTime, 0.2);
    this.current = undefined;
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
