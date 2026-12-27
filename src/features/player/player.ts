import type { Engine } from "@/lib/audio/engine";
import {
  loadMasterLevel,
  loadMix,
  resetMix,
  saveLevel,
  saveMasterLevel,
} from "@/lib/mix";
import type { Cue, OnCue } from "@/types/cue";
import type { Soundscape } from "@/types/soundscape";

import { SleepTimer } from "./sleep-timer";

export type Status = "stopped" | "playing" | "paused";

export type Playback = {
  /** The Soundscape loaded into the engine, playing or paused. */
  current: Soundscape | undefined;
  status: Status;
};

/**
 * What the listener is hearing, and everything they can do to it. It holds
 * the site's one audio engine, the levels the listener has saved and the
 * sleep timer, and keeps them in step.
 *
 * `state` and `subscribe` fit `useSyncExternalStore`.
 */
export class Player {
  private engine: Engine | undefined;
  private playback: Playback = { current: undefined, status: "stopped" };
  private readonly listeners = new Set<() => void>();
  private readonly cueListeners = new Set<(cue: Cue) => void>();
  private readonly timer = new SleepTimer({
    fadeOut: (seconds) => this.engine?.fadeOut(seconds),
    fadeBackIn: () => this.engine?.fadeBackIn(),
    stop: () => {
      this.change({ current: undefined, status: "stopped" });
      void this.engine?.stop();
    },
  });

  /** Only what a listener can do: the player ties it to the sound. */
  readonly sleepTimer: Pick<
    SleepTimer,
    "set" | "add" | "cancel" | "state" | "subscribe"
  > = this.timer;

  readonly state = () => this.playback;

  readonly subscribe = (onChange: () => void) => {
    this.listeners.add(onChange);
    return () => void this.listeners.delete(onChange);
  };

  /** Hears of every Event shortly before it plays. */
  readonly onCue: OnCue = (listener) => {
    this.cueListeners.add(listener);
    return () => void this.cueListeners.delete(listener);
  };

  /** Must run from a user gesture: browsers block audio otherwise. */
  readonly play = async (soundscape: Soundscape) => {
    // Before any waiting, or the timer could still end meanwhile.
    this.timer.cancelFade();
    const engine = await this.getEngine();
    if (!(await engine.play(soundscape, loadMix(soundscape)))) return;
    this.change({ current: soundscape, status: "playing" });
  };

  readonly pause = async () => {
    // Media keys can ask for this after everything has stopped.
    if (this.playback.status !== "stopped") {
      this.change({ ...this.playback, status: "paused" });
    }
    await this.engine?.pause();
  };

  /** Sets and remembers the volume. */
  readonly setMasterLevel = (level: number) => {
    saveMasterLevel(level);
    this.engine?.setMasterLevel(level);
  };

  /**
   * Sets and remembers how loud a Bed, an Event or the Music is. It is heard
   * at once if its Soundscape is the one playing.
   */
  readonly setLevel = (soundscape: Soundscape, id: string, level: number) => {
    saveLevel(soundscape, id, level);
    if (this.isLoaded(soundscape)) this.engine?.setLevel(id, level);
  };

  /** Puts every Bed and Event back to its default, but not the Music. */
  readonly resetMix = (soundscape: Soundscape) => {
    const mix = resetMix(soundscape);
    if (!this.isLoaded(soundscape)) return;
    for (const [id, level] of Object.entries(mix)) {
      this.engine?.setLevel(id, level);
    }
  };

  private isLoaded(soundscape: Soundscape): boolean {
    return this.engine?.playingSlug === soundscape.slug;
  }

  /**
   * The engine touches Web Audio, so it loads in the browser only, on the
   * first play.
   */
  private async getEngine(): Promise<Engine> {
    if (!this.engine) {
      const { Engine } = await import("@/lib/audio/engine");
      // A second play while this loaded may have made the engine already.
      this.engine ??= new Engine({
        masterLevel: loadMasterLevel(),
        onCue: (cue) => this.cueListeners.forEach((listener) => listener(cue)),
      });
    }
    return this.engine;
  }

  private change(next: Playback) {
    this.playback = next;
    for (const listener of this.listeners) listener();
  }
}
