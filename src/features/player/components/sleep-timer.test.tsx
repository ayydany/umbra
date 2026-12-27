import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { soundscapes } from "@/data/soundscapes";
// Loaded up front, so the player's own import of it settles under fake timers.
import "@/lib/audio/engine";
import { heard, installFakeAudio } from "@/testing/fake-audio";

import { PlayerProvider } from "../player-provider";
import { SoundscapePlayer } from "./soundscape-player";

vi.mock("@/lib/audio/session", async () => ({
  Session: (await import("@/testing/fake-audio")).FakeSession,
}));
vi.mock("@/lib/audio/output", () => ({ createOutput: () => ({}) }));

const [first, second] = soundscapes;
/** The default volume, 0.8, as a gain. */
const FULL = 0.64;

const seconds = (n: number) => act(() => vi.advanceTimersByTimeAsync(n * 1000));
const minutes = (n: number) => seconds(n * 60);
const button = (name: string) => screen.getByRole("button", { name });
async function press(name: string) {
  // As a browser does, and fireEvent alone doesn't.
  button(name).focus();
  fireEvent.click(button(name));
  await act(async () => {
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(0);
  });
}
const label = () => screen.getByText("Sleep timer").parentElement!;
const announced = () => screen.getByRole("status").textContent;
const marked = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((each) => each.textContent);
const clock = (time: string) =>
  new Date(`2026-01-10T${time}`).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

/** The player's page, and a way to go to another Soundscape's. */
function open() {
  const page = (soundscape = first!) => (
    <PlayerProvider>
      <SoundscapePlayer soundscape={soundscape} />
    </PlayerProvider>
  );
  const { rerender } = render(page());
  return { goTo: (soundscape = first!) => rerender(page(soundscape)) };
}

describe("the sleep timer", () => {
  let goTo: ReturnType<typeof open>["goTo"];

  beforeEach(async () => {
    localStorage.clear();
    vi.useFakeTimers({ now: new Date("2026-01-10T23:00:00") });
    installFakeAudio();
    ({ goTo } = open());
    expect(button("30m")).toBeDisabled();
    await press("Play");
    await seconds(5);
    vi.setSystemTime(new Date("2026-01-10T23:00:00"));
    expect(heard()).toEqual({
      slugs: [first!.slug],
      gain: expect.closeTo(FULL) as number,
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Sets 15 minutes and goes to `left` seconds before they are up. */
  async function fadeUntil(left: number) {
    await press("15m");
    await seconds(15 * 60 - left);
    expect(announced()).toBe("Fading out…");
    expect(heard().gain).toBeLessThan(FULL);
  }

  async function expectPlayingOn(slug: string) {
    await minutes(20);
    expect(heard()).toEqual({
      slugs: [slug],
      gain: expect.closeTo(FULL) as number,
    });
    expect(button("Pause")).toBeInTheDocument();
    expect(announced()).toBe("");
  }

  it("marks the length and says when the sound stops", async () => {
    expect(announced()).toBe("");
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
    await press("45m");
    expect(marked()).toEqual(["45m"]);
    expect(announced()).toBe(`Stops at ${clock("23:45")}`);
    expect(label()).toHaveTextContent("45 min left");
  });

  it("has the time left right at once on a page long open", async () => {
    await minutes(10);
    fireEvent.click(button("15m"));
    expect(label()).toHaveTextContent("· 15 min left");
  });

  it("counts down without announcing it", async () => {
    await press("15m");
    const before = announced();
    await minutes(5);
    expect(label()).toHaveTextContent("· 10 min left");
    expect(announced()).toBe(before);
  });

  it("adds time, marking the length that makes", async () => {
    await press("15m");
    await minutes(5);
    await press("+15 min");
    expect(marked()).toEqual(["30m"]);
    expect(announced()).toBe(`Stops at ${clock("23:30")}`);
    expect(label()).toHaveTextContent("25 min left");
    expect(button("+15 min")).toHaveFocus();

    await press("90m");
    await press("+15 min");
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
  });

  it("cancels, keeping the keyboard's place", async () => {
    await press("15m");
    await press("Cancel sleep timer");
    expect(screen.queryByText("+15 min")).not.toBeInTheDocument();
    expect(button("15m")).toHaveFocus();
    await expectPlayingOn(first!.slug);
  });

  it("cancels during the fade", async () => {
    await fadeUntil(5);
    await press("Cancel sleep timer");
    await seconds(2);
    expect(heard().gain).toBeCloseTo(FULL);
    await expectPlayingOn(first!.slug);
  });

  it("adds time during the fade", async () => {
    await fadeUntil(5);
    await press("+15 min");
    expect(announced()).toBe(`Stops at ${clock("23:30")}`);
    await seconds(2);
    expect(heard().gain).toBeCloseTo(FULL);
    await minutes(16);
    expect(heard().slugs).toEqual([]);
  });

  it("doesn't cut off a Soundscape switched to during the fade", async () => {
    await fadeUntil(5);
    goTo(second);
    await press("Play");
    await expectPlayingOn(second!.slug);
  });

  it("doesn't cut off a pause and play during the fade", async () => {
    await fadeUntil(15);
    await press("Pause");
    await seconds(3);
    expect(announced()).toBe(`Stops at ${clock("23:15")}`);
    await press("Play");
    await expectPlayingOn(first!.slug);
  });

  it("ends in silence though the volume moved during the fade", async () => {
    await fadeUntil(10);
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: 1 },
    });
    await seconds(1);
    expect(heard().gain).toBeCloseTo(9 / 20);
    await seconds(8.9);
    expect(heard().gain).toBeLessThan(0.01);
    await seconds(1);
    expect(heard()).toEqual({ slugs: [], gain: 0 });
  });

  it.each(["15m", "+15 min"])(
    "ends by itself, keeping the place of %s",
    async (name) => {
      await press("15m");
      button(name).focus();
      await minutes(16);
      expect(heard()).toEqual({ slugs: [], gain: 0 });
      expect(button("Play")).toBeInTheDocument();
      expect(button("15m")).toBeDisabled();
      expect(announced()).toBe("");
      expect(screen.getByRole("group", { name: "Sleep timer" })).toHaveFocus();

      await press("Play");
      await expectPlayingOn(first!.slug);
    },
  );

  it("counts on and ends while paused", async () => {
    await press("15m");
    await minutes(5);
    await press("Pause");
    await minutes(5);
    expect(label()).toHaveTextContent("5 min left");
    await minutes(6);
    expect(heard()).toEqual({ slugs: [], gain: 0 });
    expect(button("15m")).toBeDisabled();

    await press("Play");
    await expectPlayingOn(first!.slug);
  });

  it("isn't cut off when played again just as it ends", async () => {
    await press("15m");
    await minutes(15);
    expect(heard().slugs).toEqual([]);
    await press("Play");
    await expectPlayingOn(first!.slug);
  });
});
