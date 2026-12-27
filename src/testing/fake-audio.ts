import { vi } from "vitest";

import type { Soundscape } from "@/types/soundscape";

type Ramp = { kind: "set" | "linear" | "target"; at: number; value: number };

/** An AudioParam that works out its automation as the Web Audio spec says. */
class FakeParam {
  private events: (Ramp & { constant?: number })[] = [];

  setValueAtTime(value: number, at: number) {
    this.insert({ kind: "set", at, value });
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.insert({ kind: "linear", at, value });
  }
  setTargetAtTime(value: number, at: number, constant: number) {
    this.insert({ kind: "target", at, value, constant });
  }
  cancelScheduledValues(from: number) {
    this.events = this.events.filter((event) => event.at < from);
  }

  private insert(event: Ramp & { constant?: number }) {
    const next = this.events.findIndex((other) => other.at > event.at);
    this.events.splice(next < 0 ? this.events.length : next, 0, event);
  }

  valueAt(time: number): number {
    let value = 1;
    let since = 0;
    let target: { value: number; constant: number } | undefined;
    const settle = (at: number) =>
      target
        ? target.value +
          (value - target.value) * Math.exp(-(at - since) / target.constant)
        : value;
    for (const event of this.events) {
      if (event.kind === "linear") {
        const from = settle(since);
        if (time < event.at) {
          const part = (time - since) / (event.at - since);
          return from + (event.value - from) * part;
        }
        value = event.value;
        target = undefined;
      } else {
        if (event.at > time) break;
        value = event.kind === "set" ? event.value : settle(event.at);
        target =
          event.kind === "target"
            ? { value: event.value, constant: event.constant! }
            : undefined;
      }
      since = event.at;
    }
    return settle(time);
  }
}

class FakeNode {
  connect(node: unknown) {
    return node;
  }
  disconnect() {}
}

/** Its clock follows the fake timers' clock, and only while it runs. */
class FakeContext {
  readonly gains: FakeParam[] = [];
  readonly destination = new FakeNode();
  state = "suspended";
  private elapsed = 0;
  private resumedAt = 0;

  constructor() {
    contexts.push(this);
  }
  get currentTime() {
    const running =
      this.state === "running" ? performance.now() - this.resumedAt : 0;
    return (this.elapsed + running) / 1000;
  }
  async resume() {
    await Promise.resolve();
    if (this.state === "running") return;
    this.resumedAt = performance.now();
    this.state = "running";
  }
  async suspend() {
    await Promise.resolve();
    this.elapsed = this.currentTime * 1000;
    this.state = "suspended";
  }
  createGain() {
    const gain = new FakeParam();
    this.gains.push(gain);
    return Object.assign(new FakeNode(), { gain });
  }
  createMediaStreamDestination() {
    return Object.assign(new FakeNode(), { stream: {} });
  }
}

class FakeElement {
  srcObject: unknown;
  play = () => Promise.resolve();
  pause = () => {};
}

let contexts: FakeContext[] = [];
let sessions: FakeSession[] = [];

/** Stands in for the engine's `Session`, whose nodes these tests don't need. */
export class FakeSession {
  stopped = false;
  start = () => {};
  readonly levels: Record<string, number>;

  constructor(
    _ctx: unknown,
    readonly soundscape: Soundscape,
    levels: Record<string, number>,
  ) {
    this.levels = { ...levels };
    sessions.push(this);
  }
  setLevel(id: string, level: number) {
    this.levels[id] = level;
  }
  stop() {
    this.stopped = true;
  }
}

/**
 * Lets the real `Engine` run in tests, with fake timers driving its clock.
 * Mock `./session` with `FakeSession` and `./output` along with it.
 */
export function installFakeAudio() {
  contexts = [];
  sessions = [];
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("Audio", FakeElement);
}

/** The levels of the Soundscape that started last, as it was told them. */
export const heardLevels = () => sessions.at(-1)?.levels;

/** The slugs of the Soundscapes that are running, and how loud they are. */
export function heard(): { slugs: string[]; gain: number } {
  const slugs = sessions
    .filter((session) => !session.stopped)
    .map((session) => session.soundscape.slug);
  const ctx = contexts.at(-1);
  if (contexts.length > 1) throw new Error("More than one engine was made");
  const gain =
    ctx?.state === "running"
      ? ctx.gains.reduce((all, g) => all * g.valueAt(ctx.currentTime), 1)
      : 0;
  return { slugs, gain };
}
