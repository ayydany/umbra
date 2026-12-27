/** An Event about to be heard, announced a little ahead of time. */
export type Cue = {
  eventId: string;
  /** Seconds from now until it is heard. */
  startsIn: number;
  /** Seconds it lasts, without the room's reverb. */
  duration: number;
  /** dB, as rolled for this play: the listener's Mix is not in it. */
  gain: number;
  /** -1 (left) to 1 (right). */
  pan: number;
};

/** Calls `listener` with every Cue, until the returned function is called. */
export type OnCue = (listener: (cue: Cue) => void) => () => void;
