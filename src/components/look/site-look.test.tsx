import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { findSoundscape } from "@/data/soundscapes";

import { SiteLook } from "./site-look";

const dungeon = findSoundscape("wizard-in-a-dungeon")!;
const dredge = findSoundscape("lovecraftian-dredge")!;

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
    render(<SiteLook soundscape={undefined} />);
    expect(layers()).toEqual([]);
    expect(document.documentElement).not.toHaveAttribute("data-look");
  });

  it("covers the whole page, and clears when the sound stops", () => {
    const { rerender } = render(<SiteLook soundscape={dungeon} />);
    expect(layers()).toEqual(["dungeon"]);
    expect(document.documentElement).toHaveAttribute("data-look", "dungeon");
    expect(document.documentElement).toHaveAttribute("data-accent", "mauve");

    rerender(<SiteLook soundscape={undefined} />);
    expect(layers()).toEqual(["(dungeon)"]);
    expect(document.documentElement).not.toHaveAttribute("data-look");
    expect(document.documentElement).not.toHaveAttribute("data-accent");
    wait(3000);
    expect(layers()).toEqual([]);
  });

  it("fades from one look to the next", () => {
    const { rerender } = render(<SiteLook soundscape={dungeon} />);
    wait(10_000);
    rerender(<SiteLook soundscape={dredge} />);
    expect(layers()).toEqual(["(dungeon)", "deep"]);
    expect(document.documentElement).toHaveAttribute("data-look", "deep");
    wait(3000);
    expect(layers()).toEqual(["deep"]);
  });

  it("picks a look back up if the listener returns to it mid-fade", () => {
    const { rerender } = render(<SiteLook soundscape={dungeon} />);
    rerender(<SiteLook soundscape={dredge} />);
    wait(1500);
    rerender(<SiteLook soundscape={dungeon} />);
    expect(layers()).toEqual(["dungeon", "(deep)"]);
    wait(3000);
    expect(layers()).toEqual(["dungeon"]);
  });
});
