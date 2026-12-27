import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

import { MUSIC_ID, sliders, type Soundscape } from "@/types/soundscape";

/**
 * The listener's levels, remembered between visits: a Mix for each
 * Soundscape, and the master level. How and where they are stored is known
 * only here.
 */

/** A Mix: the listener's level, 0..1, for each Bed, Event and the Music. */
export type Mix = Record<string, number>;

export const DEFAULT_MASTER_LEVEL = 0.8;

const stored = z.record(z.string(), z.number().min(0).max(1));
const mixKey = ({ slug }: Soundscape) => `umbra:mix:${slug}`;
const MASTER_KEY = "umbra:master";
/** Tells this tab of a change: `storage` only reaches the others. */
const CHANGE = "umbra:storage";

/**
 * The saved Mix, laid over the Soundscape's own levels. Levels for sounds it
 * no longer has are dropped, and new sounds get their default.
 */
export function loadMix(soundscape: Soundscape): Mix {
  return mixFromJson(soundscape, localStorage.getItem(mixKey(soundscape)));
}

export function saveLevel(soundscape: Soundscape, id: string, level: number) {
  const mix = { ...loadMix(soundscape), [id]: level };
  write(mixKey(soundscape), JSON.stringify(mix));
}

/**
 * Puts every Bed and Event back to its default, and returns the Mix that
 * makes. The Music is left alone, so turning it off lasts.
 */
export function resetMix(soundscape: Soundscape): Mix {
  const music = loadMix(soundscape)[MUSIC_ID];
  const isKept = music !== undefined && music !== soundscape.music?.level;
  write(
    mixKey(soundscape),
    isKept ? JSON.stringify({ [MUSIC_ID]: music }) : null,
  );
  return loadMix(soundscape);
}

export function loadMasterLevel(): number {
  const value = localStorage.getItem(MASTER_KEY);
  const level = Number(value);
  return value !== null && level >= 0 && level <= 1
    ? level
    : DEFAULT_MASTER_LEVEL;
}

export function saveMasterLevel(level: number) {
  write(MASTER_KEY, String(level));
}

/**
 * The saved Mix, kept current. Pre-built pages render the defaults; the saved
 * Mix takes over once the page is running in a browser.
 */
export function useMix(soundscape: Soundscape): Mix {
  const json = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(mixKey(soundscape)),
    () => null,
  );
  return useMemo(() => mixFromJson(soundscape, json), [soundscape, json]);
}

/** The master level, kept current like `useMix`. */
export function useMasterLevel(): number {
  return useSyncExternalStore(
    subscribe,
    loadMasterLevel,
    () => DEFAULT_MASTER_LEVEL,
  );
}

function mixFromJson(soundscape: Soundscape, json: string | null): Mix {
  const saved = parse(json);
  return Object.fromEntries(
    sliders(soundscape).map(({ id, level }) => [id, saved?.[id] ?? level]),
  );
}

function parse(json: string | null) {
  if (json === null) return undefined;
  try {
    const result = stored.safeParse(JSON.parse(json));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new Event(CHANGE));
}

/** Hears of changes in this tab or another. */
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}
