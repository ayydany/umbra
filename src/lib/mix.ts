import { z } from "zod";

import { MUSIC_ID, type Soundscape } from "@/types/soundscape";

/** A Mix: the listener's level, 0..1, for each Bed, Event and the Music. */
export type Mix = Record<string, number>;

const stored = z.record(z.string(), z.number().min(0).max(1));
const CHANGE = "umbra:storage";
export const mixKey = (slug: string) => `umbra:mix:${slug}`;
export const MASTER_KEY = "umbra:master";
export const DEFAULT_MASTER_LEVEL = 0.8;

/** The Soundscape's own levels. */
export function defaultMix(soundscape: Soundscape): Mix {
  const { beds, events, music } = soundscape;
  return {
    ...Object.fromEntries([...beds, ...events].map((s) => [s.id, s.level])),
    ...(music && { [MUSIC_ID]: music.level }),
  };
}

/**
 * A saved Mix, as stored JSON, laid over the defaults. Levels for sounds the
 * Soundscape no longer has are dropped, and new sounds get their default.
 */
export function mixFromJson(soundscape: Soundscape, json: string | null): Mix {
  const mix = defaultMix(soundscape);
  const saved = parse(json);
  for (const id of Object.keys(mix)) {
    const level = saved?.[id];
    if (level !== undefined) mix[id] = level;
  }
  return mix;
}

export function loadMix(soundscape: Soundscape, storage = localStorage): Mix {
  return mixFromJson(soundscape, storage.getItem(mixKey(soundscape.slug)));
}

export function saveMix(slug: string, mix: Mix, storage = localStorage) {
  write(storage, mixKey(slug), JSON.stringify(mix));
}

export function clearMix(slug: string, storage = localStorage) {
  write(storage, mixKey(slug), null);
}

export function masterLevelFromString(value: string | null): number {
  const level = Number(value);
  return value !== null && level >= 0 && level <= 1
    ? level
    : DEFAULT_MASTER_LEVEL;
}

export function loadMasterLevel(storage = localStorage): number {
  return masterLevelFromString(storage.getItem(MASTER_KEY));
}

export function saveMasterLevel(level: number, storage = localStorage) {
  write(storage, MASTER_KEY, String(level));
}

/**
 * Calls `onChange` when a saved Mix or the master level changes, in this
 * tab or another. For `useSyncExternalStore`.
 */
export function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

function write(storage: Storage, key: string, value: string | null) {
  if (value === null) storage.removeItem(key);
  else storage.setItem(key, value);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGE));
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
