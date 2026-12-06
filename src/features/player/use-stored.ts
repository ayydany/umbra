import { useMemo, useSyncExternalStore } from "react";

import {
  DEFAULT_MASTER_LEVEL,
  MASTER_KEY,
  masterLevelFromString,
  mixFromJson,
  mixKey,
  subscribe,
  type Mix,
} from "@/lib/mix";
import type { Soundscape } from "@/types/soundscape";

/**
 * The listener's saved Mix for a Soundscape. Pre-built pages render the
 * defaults; the saved Mix takes over once the page is running in a browser.
 */
export function useMix(soundscape: Soundscape): Mix {
  const json = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(mixKey(soundscape.slug)),
    () => null,
  );
  return useMemo(() => mixFromJson(soundscape, json), [soundscape, json]);
}

export function useMasterLevel(): number {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(MASTER_KEY),
    () => String(DEFAULT_MASTER_LEVEL),
  );
  return masterLevelFromString(value);
}
