const MINUTE = 60_000;
/** How long before the end the sound starts to fade, in ms. */
const FADE = 20_000;

/** What the timer does to the sound. */
type Sound = {
  fadeOut: (seconds: number) => void;
  /** Undoes a `fadeOut` that hasn't finished. */
  fadeBackIn: () => void;
  stop: () => void;
};

export type Sleep = {
  /** The timer's whole length in minutes, with any time added since. */
  length: number;
  /** Epoch ms when the sound stops. */
  endsAt: number;
  /** Rounded up, so it never reads 0. */
  minutesLeft: number;
  fading: boolean;
};

/**
 * Fades the sound out and stops it once a chosen time has passed. It counts
 * down whether or not anything is playing.
 *
 * `state` and `subscribe` fit `useSyncExternalStore`. Subscribers hear of a
 * new state when what the listener is told changes, not every second.
 */
export class SleepTimer {
  private current: Sleep | undefined;
  private ticking: ReturnType<typeof setInterval> | undefined;
  private readonly listeners = new Set<() => void>();
  private sound: Sound | undefined;

  /** Gives the timer the sound to act on. Returns a way to let go of it. */
  control(sound: Sound) {
    this.sound = sound;
    return () => {
      this.cancel();
      this.sound = undefined;
    };
  }

  /** The running timer, or undefined when none is set. */
  readonly state = () => this.current;

  readonly subscribe = (onChange: () => void) => {
    this.listeners.add(onChange);
    return () => {
      this.listeners.delete(onChange);
    };
  };

  /** Starts over with this length, whatever was set before. */
  set(minutes: number) {
    this.update(minutes, Date.now() + minutes * MINUTE);
  }

  /** Puts the end back, calling off the fade if it has begun. */
  add(minutes: number) {
    if (!this.current) return;
    const { length, endsAt } = this.current;
    // The end may have just passed unnoticed, in a tab that was asleep.
    const from = Math.max(endsAt, Date.now());
    this.update(length + minutes, from + minutes * MINUTE);
  }

  cancel() {
    const fading = this.current?.fading;
    this.change(undefined);
    if (fading) this.sound?.fadeBackIn();
  }

  /**
   * For when the listener plays something: cancels a timer that is already
   * fading, and leaves one that is still waiting.
   */
  cancelFade() {
    if (this.current?.fading) this.cancel();
  }

  /** Brings the state, and the sound, in line with the clock. */
  private update(length: number, endsAt: number) {
    const left = endsAt - Date.now();
    if (left <= 0) {
      this.change(undefined);
      this.sound?.stop();
      return;
    }
    const wasFading = this.current?.fading ?? false;
    const fading = left <= FADE;
    // Noticed late, the fade is shorter rather than the end later.
    if (fading && !wasFading) this.sound?.fadeOut(left / 1000);
    if (!fading && wasFading) this.sound?.fadeBackIn();
    const minutesLeft = Math.ceil(left / MINUTE);
    this.change({ length, endsAt, minutesLeft, fading });
  }

  private change(next: Sleep | undefined) {
    const last = this.current;
    if (!next) {
      clearInterval(this.ticking);
      this.ticking = undefined;
    } else {
      // Checking the clock every second, rather than waiting out one long
      // timeout, stays right when the tab is throttled or the device sleeps.
      this.ticking ??= setInterval(() => {
        if (this.current) this.update(this.current.length, this.current.endsAt);
      }, 1000);
    }
    if (
      last?.endsAt === next?.endsAt &&
      last?.length === next?.length &&
      last?.minutesLeft === next?.minutesLeft &&
      last?.fading === next?.fading
    ) {
      return;
    }
    this.current = next;
    for (const listener of this.listeners) listener();
  }
}
