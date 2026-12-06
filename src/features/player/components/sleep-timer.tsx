import { useEffect, useState } from "react";

import { usePlayer } from "../player-context";

const OPTIONS = [15, 30, 45, 60, 90] as const;

/** Fades the Soundscape out and stops it after a chosen number of minutes. */
export function SleepTimer() {
  const { sleepAt, setSleepTimer, status } = usePlayer();
  const minutesLeft = useMinutesUntil(sleepAt);

  return (
    <div className="grid gap-2">
      <div className="flex justify-between text-sm">
        <span className="font-semibold" id="sleep-timer-label">
          Sleep timer
        </span>
        {minutesLeft !== undefined && (
          <span className="text-subtext tabular-nums">
            {minutesLeft} min left
          </span>
        )}
      </div>
      <div
        role="group"
        aria-labelledby="sleep-timer-label"
        className="flex flex-wrap gap-2"
      >
        {OPTIONS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            disabled={status === "stopped"}
            className="border-border hover:bg-surface text-text cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => setSleepTimer(minutes)}
          >
            {minutes}m
          </button>
        ))}
        {sleepAt !== undefined && (
          <button
            type="button"
            className="text-accent cursor-pointer px-2 py-1.5 text-sm font-semibold"
            onClick={() => setSleepTimer(undefined)}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

function useMinutesUntil(at: number | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (at === undefined) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [at]);
  return at === undefined
    ? undefined
    : Math.max(Math.ceil((at - now) / 60_000), 0);
}
