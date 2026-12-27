import { Link } from "react-router";

import { usePlayer } from "../player-context";
import { PauseIcon, PlayIcon } from "./icons";

/** The current Soundscape, in the header, with its play/pause. */
export function NowPlaying() {
  const { player, current, status } = usePlayer();
  if (!current || status === "stopped") return null;
  const playing = status === "playing";

  return (
    <div
      data-accent={current.accent}
      className="border-border bg-card flex min-w-0 items-center gap-2 rounded-full border py-1 pr-3 pl-1"
    >
      <button
        type="button"
        className="bg-accent text-on-accent grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full"
        aria-label={
          playing ? `Pause ${current.title}` : `Play ${current.title}`
        }
        onClick={() => void (playing ? player.pause() : player.play(current))}
      >
        {playing ? (
          <PauseIcon className="h-4 w-4" />
        ) : (
          <PlayIcon className="h-4 w-4" />
        )}
      </button>
      <Link
        to={`/s/${current.slug}`}
        className="text-text max-w-48 truncate text-sm font-semibold no-underline hover:underline"
      >
        {current.title}
      </Link>
    </div>
  );
}
