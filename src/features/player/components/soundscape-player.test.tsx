import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { findSoundscape } from "@/data/soundscapes";

import { PlayerProvider } from "../player-provider";
import { SoundscapePlayer } from "./soundscape-player";

const dungeon = findSoundscape("wizard-in-a-dungeon")!;
const musicLevel = dungeon.music!.level;
const torchLevel = dungeon.beds.find((bed) => bed.id === "torch")!.level;

// The Mix sits in a closed <details>, hence `hidden`.
const slider = (name: string) =>
  screen.getByRole("slider", { name, hidden: true });
const move = (name: string, value: number) =>
  fireEvent.change(slider(name), { target: { value } });
const reset = (name: string) =>
  screen.queryByRole("button", { name, hidden: true });

describe("resetting levels", () => {
  beforeEach(() => {
    localStorage.clear();
    render(
      <PlayerProvider>
        <SoundscapePlayer soundscape={dungeon} />
      </PlayerProvider>,
    );
  });
  afterEach(cleanup);

  it("offers no reset for a Volume or Music that hasn't moved", () => {
    expect(reset("Reset volume")).not.toBeInTheDocument();
    expect(reset("Reset music")).not.toBeInTheDocument();
  });

  it("resets Volume and Music each on its own", async () => {
    move("Volume", 0.2);
    move("Music", 0.9);

    await userEvent.click(reset("Reset volume")!);
    expect(slider("Volume")).toHaveValue("0.8");
    expect(slider("Volume")).toHaveFocus();
    expect(slider("Music")).toHaveValue("0.9");
    expect(reset("Reset volume")).not.toBeInTheDocument();

    await userEvent.click(reset("Reset music")!);
    expect(slider("Music")).toHaveValue(String(musicLevel));
    expect(reset("Reset music")).not.toBeInTheDocument();
  });

  it("leaves the Music alone when the Mix is reset", async () => {
    move("Music", 0);
    move("Torch", 0.1);

    await userEvent.click(reset("Reset")!);
    expect(slider("Torch")).toHaveValue(String(torchLevel));
    expect(slider("Music")).toHaveValue("0");
  });
});
