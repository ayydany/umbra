import type { Range, SoundEvent } from "@/types/soundscape";

/** A source of uniform randomness in [0, 1), swappable in tests. */
export type Random = () => number;

/** How one play of an Event sounds. */
export type Roll = {
  /** dB. */
  gain: number;
  /** Playback-rate multiplier. */
  pitch: number;
  pan: number;
};

/** One play of an Event, decided ahead of time. */
export type Play = Roll & {
  eventId: string;
  /** Audio-clock seconds at which it starts. */
  time: number;
  variation: number;
};

export function between([min, max]: Range, random: Random): number {
  return min + (max - min) * random();
}

/** What a schedule plays: Events, and the Music's Parts as Events. */
export type Recurring = SoundEvent & {
  /**
   * Set for a Part. It never plays the same Phrase twice running, and the
   * lead Part comes in first, so the Music is heard soon after starting.
   */
  part?: "lead" | "other";
};

/** Seconds before the lead Part comes in. */
const LEAD_IN = 2;

/** Decides each Event's plays: when, which Variation and how it sounds. */
export class EventSchedule {
  private readonly next = new Map<string, number>();
  private readonly last = new Map<string, number>();

  /**
   * `isAudible` says whether an Event's slider is above zero. A silent Event
   * keeps its rhythm but emits no plays, so raising its slider brings it
   * back at its usual pace.
   */
  constructor(
    private readonly events: readonly Recurring[],
    start: number,
    private readonly isAudible: (eventId: string) => boolean,
    private readonly random: Random = Math.random,
  ) {
    // The first play lands anywhere within one gap, so a Soundscape doesn't
    // open with silence for each Event's whole minimum gap.
    for (const event of events) {
      const wait =
        event.part === "lead" ? LEAD_IN : event.gap[1] * this.random();
      this.next.set(event.id, start + wait);
    }
  }

  /** Every play that starts before `until`, in time order. */
  due(until: number): Play[] {
    const plays: Play[] = [];
    for (const event of this.events) {
      let time = this.next.get(event.id) ?? until;
      while (time < until) {
        if (this.isAudible(event.id)) plays.push(this.roll(event, time));
        time += Math.max(between(event.gap, this.random), 0.05);
      }
      this.next.set(event.id, time);
    }
    return plays.sort((a, b) => a.time - b.time);
  }

  private pick(event: Recurring): number {
    const count = event.variations.length;
    const last = this.last.get(event.id);
    let picked: number;
    if (event.part && last !== undefined && count > 1) {
      // Any but the last one: step past it.
      picked = Math.floor(this.random() * (count - 1));
      if (picked >= last) picked++;
    } else {
      picked = Math.floor(this.random() * count);
    }
    this.last.set(event.id, picked);
    return picked;
  }

  private roll(event: Recurring, time: number): Play {
    return {
      eventId: event.id,
      time,
      variation: this.pick(event),
      gain: between(event.gain, this.random),
      pitch: between(event.pitch, this.random),
      pan: between(event.pan, this.random),
    };
  }
}
