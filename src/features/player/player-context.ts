import { createContext, useContext } from "react";

import type { Soundscape } from "@/types/soundscape";

import type { SleepTimer } from "./sleep-timer";

export type Status = "stopped" | "playing" | "paused";

export type Player = {
  /** The Soundscape loaded into the engine, playing or paused. */
  current: Soundscape | undefined;
  status: Status;
  sleepTimer: SleepTimer;
  play: (soundscape: Soundscape) => Promise<void>;
  pause: () => Promise<void>;
  setMasterLevel: (level: number) => void;
  setLevel: (soundscape: Soundscape, soundId: string, level: number) => void;
};

export const PlayerContext = createContext<Player | undefined>(undefined);

export function usePlayer(): Player {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer needs a PlayerProvider");
  return player;
}
