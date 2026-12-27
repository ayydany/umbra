import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { findSoundscape } from "@/data/soundscapes";
import type { Cue } from "@/types/cue";

import { LookPanel } from "./look-panel";
import { SiteLook } from "./site-look";

const dungeon = findSoundscape("wizard-in-a-dungeon")!;
const dredge = findSoundscape("lovecraftian-dredge")!;

/** Stands in for the player: `announce` is the engine's side of it. */
const listeners = new Set<(cue: Cue) => void>();
const onCue = (listener: (cue: Cue) => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const announce = (eventId: string, cue: Partial<Cue> = {}) =>
  act(() =>
    listeners.forEach((listener) =>
      listener({
        eventId,
        startsIn: 2,
        duration: 5,
        gain: -5,
        pan: 0,
        ...cue,
      }),
    ),
  );

/** The looks on screen, with those on their way out in brackets. */
const layers = () =>
  [...document.querySelectorAll<HTMLElement>(".site-look")].map((layer) =>
    layer.dataset.leaving === undefined
      ? layer.dataset.look
      : `(${layer.dataset.look})`,
  );
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("the look the site wears", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("is plain until something plays", () => {
    render(<SiteLook onCue={onCue} soundscape={undefined} />);
    expect(layers()).toEqual([]);
    expect(document.documentElement).not.toHaveAttribute("data-look");
  });

  it("covers the whole page, and clears when the sound stops", () => {
    const { rerender } = render(
      <SiteLook onCue={onCue} soundscape={dungeon} />,
    );
    expect(layers()).toEqual(["dungeon"]);
    expect(document.documentElement).toHaveAttribute("data-look", "dungeon");
    expect(document.documentElement).toHaveAttribute("data-accent", "mauve");

    rerender(<SiteLook onCue={onCue} soundscape={undefined} />);
    expect(layers()).toEqual(["(dungeon)"]);
    expect(document.documentElement).not.toHaveAttribute("data-look");
    expect(document.documentElement).not.toHaveAttribute("data-accent");
    wait(3000);
    expect(layers()).toEqual([]);
  });

  it("fades from one look to the next", () => {
    const { rerender } = render(
      <SiteLook onCue={onCue} soundscape={dungeon} />,
    );
    wait(10_000);
    rerender(<SiteLook onCue={onCue} soundscape={dredge} />);
    expect(layers()).toEqual(["(dungeon)", "deep"]);
    expect(document.documentElement).toHaveAttribute("data-look", "deep");
    wait(3000);
    expect(layers()).toEqual(["deep"]);
  });

  it("picks a look back up if the listener returns to it mid-fade", () => {
    const { rerender } = render(
      <SiteLook onCue={onCue} soundscape={dungeon} />,
    );
    rerender(<SiteLook onCue={onCue} soundscape={dredge} />);
    wait(1500);
    rerender(<SiteLook onCue={onCue} soundscape={dungeon} />);
    expect(layers()).toEqual(["dungeon", "(deep)"]);
    wait(3000);
    expect(layers()).toEqual(["dungeon"]);
  });
});

/** Each Event with a picture, and what moves with it. */
const PICTURES = [
  ["alchemists-tower-in-a-storm", "thunder", ".storm-flash"],
  ["lovecraftian-dredge", "it-rises", ".beast"],
  ["the-wayfarers-glade", "sprites", ".sprite > svg"],
  ["the-wayfarers-glade", "the-grove-sings", ".stag"],
  ["wizard-in-a-dungeon", "distant-chanting", ".dungeon-ward"],
] as const;

const cued = () =>
  document.querySelectorAll<HTMLElement>('.site-look [data-cue="on"]');

describe("the parts of a look that move with a sound", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each(PICTURES)("in %s, %s has a picture", (slug, eventId, selector) => {
    const soundscape = findSoundscape(slug)!;
    expect(soundscape.events.map(({ id }) => id)).toContain(eventId);
    render(<SiteLook onCue={onCue} soundscape={soundscape} />);
    expect(document.querySelector(selector)).toHaveAttribute("data-cue", "off");

    // An Event at zero is never announced, so waiting is all it does.
    wait(3_600_000);
    announce("another-event");
    expect(cued()).toHaveLength(0);

    announce(eventId, { startsIn: 1.5, duration: 12 });
    const picture = [...cued()].find((element) => element.matches(selector));
    expect(picture).toBeDefined();
    expect(picture!.style.getPropertyValue("--cue-in")).toBe("1.5s");
    expect(picture!.style.getPropertyValue("--cue-for")).toBe("12s");

    fireEvent.animationEnd(picture!);
    expect(cued()).toHaveLength(0);
  });

  it("isn't cut short by an animation inside it", () => {
    render(<SiteLook onCue={onCue} soundscape={dredge} />);
    announce("it-rises");
    const count = cued().length;
    fireEvent.animationEnd(document.querySelector(".hull")!);
    expect(cued()).toHaveLength(count);
  });

  it("flashes only for thunder that is near, and not for a while after", () => {
    const tower = findSoundscape("alchemists-tower-in-a-storm")!;
    render(<SiteLook onCue={onCue} soundscape={tower} />);
    const flashes = (gain: number) => {
      announce("thunder", { gain });
      const seen = cued().length > 0;
      if (seen) fireEvent.animationEnd(cued()[0]!);
      return seen;
    };
    expect(flashes(-13)).toBe(false);
    expect(flashes(-6)).toBe(true);
    wait(30_000);
    expect(flashes(-6)).toBe(false);
    wait(31_000);
    expect(flashes(-6)).toBe(true);
  });

  it("winks in one sprite, on the side it is heard from", () => {
    const glade = findSoundscape("the-wayfarers-glade")!;
    render(<SiteLook onCue={onCue} soundscape={glade} />);
    const at = (pan: number) => {
      announce("sprites", { pan });
      expect(cued()).toHaveLength(1);
      const [sprite] = cued();
      const x = sprite!.parentElement!.style.getPropertyValue("--x");
      fireEvent.animationEnd(sprite!);
      return Number(x);
    };
    expect(at(-1)).toBeLessThan(50);
    expect(at(1)).toBeGreaterThan(at(0));
  });

  it("holds still while the sound is paused", () => {
    const { rerender } = render(
      <SiteLook onCue={onCue} soundscape={dredge} paused />,
    );
    const layer = document.querySelector(".site-look");
    expect(layer).toHaveAttribute("data-paused");
    rerender(<SiteLook onCue={onCue} soundscape={dredge} />);
    expect(layer).not.toHaveAttribute("data-paused");
  });

  it("leaves a look on its way out alone", () => {
    const { rerender } = render(
      <SiteLook onCue={onCue} soundscape={dungeon} />,
    );
    rerender(<SiteLook onCue={onCue} soundscape={dredge} />);
    announce("distant-chanting");
    expect(cued()).toHaveLength(0);
  });

  it("moves on its own on a card, where there is no sound", () => {
    render(<LookPanel soundscape={dredge}>Text</LookPanel>);
    expect(document.querySelector(".beast")).not.toHaveAttribute("data-cue");
  });
});
