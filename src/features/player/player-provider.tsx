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
import type { Cue, OnCue } from "@/types/cue";
import type { Soundscape } from "@/types/soundscape";

import { PlayerContext, type Player, type Status } from "./player-context";
import { SleepTimer } from "./sleep-timer";

/**
 * Holds the one audio engine for the whole site, so audio keeps playing
 * while the listener moves between pages.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const engine = useRef<Engine | undefined>(undefined);
  const [current, setCurrent] = useState<Soundscape>();
  const [status, setStatus] = useState<Status>("stopped");
  const [sleepTimer] = useState(() => new SleepTimer());
  const [cueListeners] = useState(() => new Set<(cue: Cue) => void>());

  useEffect(
    () =>
      sleepTimer.control({
        fadeOut: (seconds) => engine.current?.fadeOut(seconds),
        fadeBackIn: () => engine.current?.fadeBackIn(),
        stop: () => {
          setStatus("stopped");
          setCurrent(undefined);
          void engine.current?.stop();
        },
      }),
    [sleepTimer],
  );

  // The engine module touches Web Audio, so it loads in the browser only,
  // on the first play.
  const getEngine = useCallback(async () => {
    if (!engine.current) {
      const { Engine } = await import("@/lib/audio/engine");
      // A second play while this loaded may have made the engine already.
      if (!engine.current) {
        engine.current = new Engine((cue) =>
          cueListeners.forEach((listener) => listener(cue)),
        );
        engine.current.setMasterLevel(loadMasterLevel());
      }
    }
    return engine.current;
  }, [cueListeners]);

  const onCue = useCallback<OnCue>(
    (listener) => {
      cueListeners.add(listener);
      return () => void cueListeners.delete(listener);
    },
    [cueListeners],
  );

  const play = useCallback(
    async (soundscape: Soundscape) => {
      // Before any waiting, or the timer could still end meanwhile.
      sleepTimer.cancelFade();
      const audio = await getEngine();
      if (!(await audio.play(soundscape, loadMix(soundscape)))) return;
      setCurrent(soundscape);
      setStatus("playing");
    },
    [getEngine, sleepTimer],
  );

  const pause = useCallback(async () => {
    // Media keys can ask for this after everything has stopped.
    setStatus((status) => (status === "stopped" ? status : "paused"));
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

  useMediaSession(current, status, play, pause);

  const value = useMemo<Player>(
    () => ({
      current,
      status,
      sleepTimer,
      onCue,
      play,
      pause,
      setMasterLevel,
      setLevel,
    }),
    [current, status, sleepTimer, onCue, play, pause, setMasterLevel, setLevel],
  );

  return <PlayerContext value={value}>{children}</PlayerContext>;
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
