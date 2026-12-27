import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SleepTimer } from "./sleep-timer";

const START = new Date("2026-01-10T23:00:00").getTime();
const MINUTE = 60_000;
const seconds = (n: number) => vi.advanceTimersByTime(n * 1000);
const minutes = (n: number) => seconds(n * 60);

describe("SleepTimer", () => {
  let timer: SleepTimer;
  let release: () => void;
  const sound = { fadeOut: vi.fn(), fadeBackIn: vi.fn(), stop: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    vi.clearAllMocks();
    timer = new SleepTimer();
    release = timer.control(sound);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits, fades for the last 20 seconds, then stops", () => {
    timer.set(15);
    expect(timer.state()).toEqual({
      length: 15,
      endsAt: START + 15 * MINUTE,
      minutesLeft: 15,
      fading: false,
    });

    seconds(15 * 60 - 21);
    expect(sound.fadeOut).not.toHaveBeenCalled();
    seconds(1);
    expect(sound.fadeOut).toHaveBeenCalledExactlyOnceWith(20);
    expect(timer.state()).toMatchObject({ fading: true, minutesLeft: 1 });

    seconds(19);
    expect(sound.stop).not.toHaveBeenCalled();
    seconds(1);
    expect(sound.stop).toHaveBeenCalledOnce();
    expect(timer.state()).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("only tells subscribers what has changed", () => {
    const onChange = vi.fn();
    const unsubscribe = timer.subscribe(onChange);
    timer.set(15);
    expect(onChange).toHaveBeenCalledTimes(1);
    const state = timer.state();
    seconds(30);
    expect(timer.state()).toBe(state);
    minutes(1);
    expect(timer.state()?.minutesLeft).toBe(14);
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    timer.cancel();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("starts over when set again", () => {
    timer.set(15);
    minutes(10);
    timer.set(30);
    minutes(29);
    expect(sound.fadeOut).not.toHaveBeenCalled();
    expect(timer.state()?.length).toBe(30);
    minutes(1);
    expect(sound.stop).toHaveBeenCalledOnce();
  });

  it("adds time to what is left", () => {
    timer.add(15);
    expect(timer.state()).toBeUndefined();

    timer.set(15);
    minutes(10);
    timer.add(15);
    expect(timer.state()).toMatchObject({
      length: 30,
      endsAt: START + 30 * MINUTE,
      minutesLeft: 20,
    });
  });

  it.each([
    ["added to", () => timer.add(15)],
    ["set again", () => timer.set(15)],
  ])("calls the fade off, and fades later, when %s", (_, extend) => {
    timer.set(15);
    seconds(15 * 60 - 5);
    extend();
    expect(sound.fadeBackIn).toHaveBeenCalledOnce();
    expect(timer.state()?.fading).toBe(false);

    minutes(14);
    expect(sound.stop).not.toHaveBeenCalled();
    minutes(2);
    expect(sound.fadeOut).toHaveBeenCalledTimes(2);
    expect(sound.stop).toHaveBeenCalledOnce();
  });

  it("does nothing more once cancelled", () => {
    timer.set(15);
    timer.cancel();
    expect(timer.state()).toBeUndefined();
    expect(sound.fadeBackIn).not.toHaveBeenCalled();
    minutes(20);
    expect(sound.fadeOut).not.toHaveBeenCalled();
    expect(sound.stop).not.toHaveBeenCalled();
  });

  it("brings the sound back when cancelled during the fade", () => {
    timer.set(15);
    seconds(15 * 60 - 5);
    timer.cancel();
    expect(sound.fadeBackIn).toHaveBeenCalledOnce();
    minutes(1);
    expect(sound.stop).not.toHaveBeenCalled();
  });

  it("cancels only a fade when something is played", () => {
    timer.set(15);
    timer.cancelFade();
    expect(timer.state()).toBeDefined();
    seconds(15 * 60 - 5);
    timer.cancelFade();
    expect(timer.state()).toBeUndefined();
    expect(sound.fadeBackIn).toHaveBeenCalledOnce();
  });

  // Throttled tabs and sleeping devices: the clock moves, the timers don't.
  it("goes by the clock when its ticks come late", () => {
    timer.set(15);
    vi.setSystemTime(START + 15 * MINUTE - 6000);
    seconds(1);
    expect(sound.fadeOut).toHaveBeenCalledExactlyOnceWith(5);

    timer.set(15);
    vi.setSystemTime(START + 60 * MINUTE);
    seconds(1);
    expect(sound.stop).toHaveBeenCalledOnce();
  });

  it("adds time from now when the end passed unnoticed", () => {
    timer.set(15);
    vi.setSystemTime(START + 60 * MINUTE);
    timer.add(15);
    expect(timer.state()?.minutesLeft).toBe(15);
    expect(sound.stop).not.toHaveBeenCalled();
  });

  it("is cancelled when the sound is let go", () => {
    timer.set(15);
    release();
    expect(timer.state()).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });
});
