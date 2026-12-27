import { useEffect, useState, type ReactNode } from "react";

import { Player } from "./player";
import { PlayerContext, usePlayer } from "./player-context";

/**
 * Holds the one player for the whole site, so audio keeps playing while the
 * listener moves between pages.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const [player] = useState(() => new Player());
  // Or it would go on counting with nobody to see it.
  useEffect(() => () => player.sleepTimer.cancel(), [player]);

  return (
    <PlayerContext value={player}>
      <MediaSession />
      {children}
    </PlayerContext>
  );
}

/** Lock-screen and media-key controls. */
function MediaSession() {
  const { player, current, status } = usePlayer();
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = current
      ? new MediaMetadata({ title: current.title, artist: "Umbra" })
      : null;
    session.playbackState = status === "stopped" ? "none" : status;
    session.setActionHandler(
      "play",
      current ? () => void player.play(current) : null,
    );
    session.setActionHandler("pause", () => void player.pause());
    session.setActionHandler("stop", () => void player.pause());
  }, [player, current, status]);
  return null;
}
