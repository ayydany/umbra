import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Engine } from "@/lib/audio/engine";
import { loadMasterLevel, loadMix, saveMasterLevel } from "@/lib/mix";
import type { Soundscape } from "@/types/soundscape";

import { PlayerContext, type Player, type Status } from "./player-context";

/** How long the sleep timer's fade lasts, in seconds. */
const SLEEP_FADE = 20;

/**
 * Holds the one audio engine for the whole site, so audio keeps playing
 * while the listener moves between pages.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const engine = useRef<Engine | undefined>(undefined);
  const [current, setCurrent] = useState<Soundscape>();
  const [status, setStatus] = useState<Status>("stopped");
  const [sleepAt, setSleepAt] = useState<number>();

  // The engine module touches Web Audio, so it loads in the browser only,
  // on the first play.
  const getEngine = useCallback(async () => {
    if (!engine.current) {
      const { Engine } = await import("@/lib/audio/engine");
      engine.current = new Engine();
      engine.current.setMasterLevel(loadMasterLevel());
    }
    return engine.current;
  }, []);

  const play = useCallback(
    async (soundscape: Soundscape) => {
      const audio = await getEngine();
      await audio.play(soundscape, loadMix(soundscape));
      setCurrent(soundscape);
      setStatus("playing");
    },
    [getEngine],
  );

  const pause = useCallback(async () => {
    setStatus("paused");
    await engine.current?.pause();
  }, []);

  const setMasterLevel = useCallback((level: number) => {
    saveMasterLevel(level);
    engine.current?.setMasterLevel(level);
  }, []);

  const setLevel = useCallback(
    (soundscape: Soundscape, soundId: string, level: number) => {
      if (engine.current?.playingSlug === soundscape.slug) {
        engine.current.setLevel(soundId, level);
      }
    },
    [],
  );

  useSleepTimer(sleepAt, async () => {
    setSleepAt(undefined);
    await engine.current?.fadeOutAndStop(SLEEP_FADE);
    setStatus("stopped");
    setCurrent(undefined);
  });

  const setSleepTimer = useCallback((minutes: number | undefined) => {
    setSleepAt(minutes ? Date.now() + minutes * 60_000 : undefined);
  }, []);

  useMediaSession(current, status, play, pause);

  const value = useMemo<Player>(
    () => ({
      current,
      status,
      sleepAt,
      play,
      pause,
      setMasterLevel,
      setLevel,
      setSleepTimer,
    }),
    [
      current,
      status,
      sleepAt,
      play,
      pause,
      setMasterLevel,
      setLevel,
      setSleepTimer,
    ],
  );

  return <PlayerContext value={value}>{children}</PlayerContext>;
}

/** Calls `onEnd` once `endAt` passes, with the fade finishing on time. */
function useSleepTimer(endAt: number | undefined, onEnd: () => Promise<void>) {
  const callback = useRef(onEnd);
  useEffect(() => {
    callback.current = onEnd;
  });
  useEffect(() => {
    if (endAt === undefined) return;
    const delay = Math.max(endAt - Date.now() - SLEEP_FADE * 1000, 0);
    const timer = setTimeout(() => void callback.current(), delay);
    return () => clearTimeout(timer);
  }, [endAt]);
}

/** Lock-screen and media-key controls. */
function useMediaSession(
  current: Soundscape | undefined,
  status: Status,
  play: (soundscape: Soundscape) => Promise<void>,
  pause: () => Promise<void>,
) {
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = current
      ? new MediaMetadata({ title: current.title, artist: "Umbra" })
      : null;
    session.playbackState =
      status === "stopped"
        ? "none"
        : status === "playing"
          ? "playing"
          : "paused";
    session.setActionHandler("play", current ? () => void play(current) : null);
    session.setActionHandler("pause", () => void pause());
    session.setActionHandler("stop", () => void pause());
  }, [current, status, play, pause]);
}
