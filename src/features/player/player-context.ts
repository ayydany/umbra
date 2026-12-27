import { createContext, useContext, useSyncExternalStore } from "react";

import type { Player } from "./player";

export const PlayerContext = createContext<Player | undefined>(undefined);

/** The site's player, with what is playing now. */
export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer needs a PlayerProvider");
  const { current, status } = useSyncExternalStore(
    player.subscribe,
    player.state,
    player.state,
  );
  return { player, current, status };
}
