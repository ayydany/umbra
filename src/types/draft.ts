/**
 * A Draft as the dev server lists it for the Workbench. Shared by the page
 * and `scripts/workbench-plugin.ts`; nothing here reaches production.
 */
export type Draft = {
  /** The Soundscape's slug: the first folder under `audio-src/_drafts`. */
  soundscape: string;
  /** The Bed or Event it is for: the second folder. */
  sound: string;
  /** The file's name without its extension, such as `v2`. */
  version: string;
  /** Where to fetch it encoded. Changes whenever it would sound different. */
  url: string;
  /** Long recordings are encoded as Beds, short ones as Event Variations. */
  isLong: boolean;
};

export const DRAFTS_URL = "/@workbench/drafts";

/** Sent when Drafts change, naming the one just saved, if any. */
export const DRAFTS_CHANGED = "umbra:drafts";
export type DraftsChanged = {
  saved?: Pick<Draft, "soundscape" | "sound" | "version">;
};

/** Sent when a prepared file in `public/audio` changes. */
export const AUDIO_CHANGED = "umbra:audio";
export type AudioChanged = { file: string };

declare module "vite/types/customEvent.d.ts" {
  interface CustomEventMap {
    [DRAFTS_CHANGED]: DraftsChanged;
    [AUDIO_CHANGED]: AudioChanged;
  }
}
