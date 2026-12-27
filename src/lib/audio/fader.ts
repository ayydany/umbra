/**
 * A gain that starts at 1, moves in straight lines, and can be turned round
 * midway without a jump.
 *
 * It works out where it is by itself. Dropping a ramp midway puts a gain
 * back where the ramp began, and Firefox's `gain.value` doesn't follow
 * ramps, so neither can be relied on.
 */
export class Fader {
  readonly node: GainNode;
  private ramp = { from: 1, to: 1, start: 0, end: 0 };

  constructor(private readonly ctx: BaseAudioContext) {
    this.node = ctx.createGain();
  }

  /** Heads for `gain` from wherever it is now, arriving in `seconds`. */
  fadeTo(gain: number, seconds: number) {
    const now = this.ctx.currentTime;
    const from = this.valueAt(now);
    this.ramp = { from, to: gain, start: now, end: now + seconds };
    this.node.gain.cancelScheduledValues(now);
    this.node.gain.setValueAtTime(from, now);
    this.node.gain.linearRampToValueAtTime(gain, now + seconds);
  }

  private valueAt(time: number): number {
    const { from, to, start, end } = this.ramp;
    if (time >= end) return to;
    return from + ((to - from) * (time - start)) / (end - start);
  }
}
