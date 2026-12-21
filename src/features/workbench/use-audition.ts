import { useCallback, useEffect, useRef, useState } from "react";

import type { Roll } from "@/lib/audio/schedule";
import { loadMasterLevel } from "@/lib/mix";
import type { Soundscape } from "@/types/soundscape";

import { Auditioner, type Setting } from "./auditioner";
import type { Playable } from "./catalog";

/** One request to hear something. `key` identifies it on the page. */
export type Audition = {
  key: string;
  soundscape: Soundscape;
  playable: Playable;
  setting: Setting;
  roll: Roll;
};

/** Identifies the audio code in use: hot reloading an edited Synth swaps it. */
export const audioCode = () => Auditioner;

/** Plays auditions and tracks what can be heard. */
export function useAudition() {
  const context = useRef<AudioContext | undefined>(undefined);
  const current = useRef<
    { auditioner: Auditioner; madeBy: typeof Auditioner } | undefined
  >(undefined);
  const ending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** The audition sounding now. */
  const [playing, setPlaying] = useState<Audition>();
  /** Whether a whole Soundscape is running around it. */
  const [surrounded, setSurrounded] = useState(false);
  const [error, setError] = useState<string>();
  /** Browsers allow sound only once the page has been clicked. */
  const [armed, setArmed] = useState(false);

  const getAuditioner = useCallback(() => {
    // Hot reloading replaces the class when audio code changes. The context
    // is kept, since a new one would need another click.
    if (current.current?.madeBy !== Auditioner) {
      current.current?.auditioner.stop();
      context.current ??= new AudioContext({ latencyHint: "interactive" });
      const auditioner = new Auditioner(context.current);
      auditioner.setMasterLevel(loadMasterLevel());
      current.current = { auditioner, madeBy: Auditioner };
    }
    return current.current.auditioner;
  }, []);

  const play = useCallback(
    async (audition: Audition) => {
      const { soundscape, playable, setting, roll } = audition;
      clearTimeout(ending.current);
      setArmed(true);
      setError(undefined);
      setPlaying(audition);
      try {
        const seconds = await getAuditioner().play(
          soundscape,
          playable,
          setting,
          roll,
        );
        if (seconds === undefined) return;
        setSurrounded(setting === "full");
        if (Number.isFinite(seconds)) {
          ending.current = setTimeout(
            () => setPlaying(undefined),
            seconds * 1000,
          );
        }
      } catch (cause) {
        setPlaying((now) => (now === audition ? undefined : now));
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    },
    [getAuditioner],
  );

  const stop = useCallback(() => {
    clearTimeout(ending.current);
    current.current?.auditioner.stop();
    setPlaying(undefined);
    setSurrounded(false);
  }, []);

  const setMasterLevel = useCallback((level: number) => {
    current.current?.auditioner.setMasterLevel(level);
  }, []);

  const forget = useCallback((file: string) => {
    current.current?.auditioner.forget(file);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(ending.current);
      current.current?.auditioner.stop();
    },
    [],
  );

  return {
    playing,
    surrounded,
    error,
    armed,
    play,
    stop,
    setMasterLevel,
    forget,
  };
}
