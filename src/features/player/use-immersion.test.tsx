import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IDLE, useImmersion } from "./use-immersion";

function Page({ active }: { active: boolean }) {
  useImmersion(active);
  return (
    <div className="recedes">
      <button>Reset</button>
    </div>
  );
}

const immersed = () => "immersed" in document.documentElement.dataset;
const idle = (ms = IDLE) => act(() => void vi.advanceTimersByTime(ms));

describe("immersion", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("comes once the listener has done nothing for a while", () => {
    render(<Page active />);
    idle(IDLE - 1);
    expect(immersed()).toBe(false);
    idle(1);
    expect(immersed()).toBe(true);
  });

  it.each([
    [
      "moving the pointer",
      () => fireEvent.pointerMove(document.body, { movementX: 5 }),
    ],
    ["tapping", () => fireEvent.pointerDown(document.body)],
    ["scrolling", () => fireEvent.wheel(document.body)],
    ["pressing a key", () => fireEvent.keyDown(document.body)],
  ])("ends on %s, and comes back after", (_, action) => {
    render(<Page active />);
    idle();
    action();
    expect(immersed()).toBe(false);
    idle();
    expect(immersed()).toBe(true);
  });

  it("waits while a control is in use from the keyboard", () => {
    const { getByRole } = render(<Page active />);
    fireEvent.keyDown(document.body, { key: "Tab" });
    const button = getByRole("button");
    button.focus();
    idle(IDLE * 3);
    expect(immersed()).toBe(false);
    button.blur();
    idle();
    expect(immersed()).toBe(true);
  });

  it("ends when the sound does, or when the listener leaves the page", () => {
    const { rerender, unmount } = render(<Page active />);
    idle();
    rerender(<Page active={false} />);
    expect(immersed()).toBe(false);
    idle(IDLE * 3);
    expect(immersed()).toBe(false);

    rerender(<Page active />);
    idle();
    expect(immersed()).toBe(true);
    unmount();
    expect(immersed()).toBe(false);
  });
});
