import { useEffect, useRef, useSyncExternalStore } from "react";

import { Button } from "@/components/button";

import { usePlayer } from "../player-context";

const OPTIONS = [15, 30, 45, 60, 90] as const;
const EXTRA = 15;

/** Fades the Soundscape out and stops it after a chosen number of minutes. */
export function SleepTimer() {
  const { player, status } = usePlayer();
  const { sleepTimer } = player;
  const sleep = useSyncExternalStore(
    sleepTimer.subscribe,
    sleepTimer.state,
    () => undefined,
  );
  const isSet = sleep !== undefined;
  const options = useRef<HTMLDivElement>(null);
  const hasFocus = useRef(false);

  // When the timer goes, the button in focus may go or be disabled with it.
  // Focus then moves to a length, or to the group if none can be pressed.
  useEffect(() => {
    const group = options.current;
    const lost =
      hasFocus.current &&
      document.activeElement?.matches("body, button:disabled");
    if (!group || !lost) return;
    const next = group.querySelector<HTMLElement>("button:enabled") ?? group;
    next.focus({ preventScroll: true });
  }, [isSet, status]);

  return (
    <div
      className="grid grid-cols-1 gap-2"
      onFocus={() => (hasFocus.current = true)}
      onBlur={() => (hasFocus.current = false)}
    >
      <div className="flex flex-wrap justify-between gap-x-4 text-sm">
        <span className="font-semibold" id="sleep-timer-label">
          Sleep timer
        </span>
        <span className="text-subtext tabular-nums">
          {/* Only this part is announced, so the minutes count down quietly. */}
          <span role="status">
            {sleep && stopMessage(sleep, status === "playing")}
          </span>
          {sleep && !sleep.fading && ` · ${sleep.minutesLeft} min left`}
        </span>
      </div>
      <div
        ref={options}
        role="group"
        aria-labelledby="sleep-timer-label"
        tabIndex={-1}
        className="grid max-w-sm grid-cols-[repeat(auto-fit,minmax(3rem,1fr))] gap-2"
      >
        {OPTIONS.map((minutes) => (
          <Button
            key={minutes}
            variant={sleep?.length === minutes ? "primary" : "secondary"}
            size="touch"
            disabled={status === "stopped"}
            aria-pressed={sleep?.length === minutes}
            onClick={() => sleepTimer.set(minutes)}
          >
            {minutes}m
          </Button>
        ))}
      </div>
      {isSet && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="touch"
            onClick={() => sleepTimer.add(EXTRA)}
          >
            +{EXTRA} min
          </Button>
          <button
            type="button"
            aria-label="Cancel sleep timer"
            className="text-accent min-h-11 cursor-pointer px-3 text-sm font-semibold"
            onClick={() => sleepTimer.cancel()}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function stopMessage(
  { endsAt, fading }: { endsAt: number; fading: boolean },
  playing: boolean,
) {
  // Paused, there is nothing to hear fading.
  if (fading && playing) return "Fading out…";
  const time = new Date(endsAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  return `Stops at ${time}`;
}
