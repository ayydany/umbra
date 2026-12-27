import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { soundscapes } from "@/data/soundscapes";

import { LookPanel } from "./look-panel";

describe("a panel with a look of its own", () => {
  afterEach(cleanup);

  it.each(soundscapes.map((s) => [s.title, s] as const))(
    "hides the picture for %s from screen readers, but not what is on it",
    (_, soundscape) => {
      const { container } = render(
        <LookPanel soundscape={soundscape}>
          <button>Play</button>
        </LookPanel>,
      );
      expect(screen.getByRole("button", { name: "Play" })).toBeVisible();
      const picture = container.querySelector("[aria-hidden=true]");
      expect(picture).not.toBeEmptyDOMElement();
      expect(picture).not.toContainElement(screen.getByRole("button"));
    },
  );
});
