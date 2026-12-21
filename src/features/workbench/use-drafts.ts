import { useCallback, useEffect, useState } from "react";

import {
  AUDIO_CHANGED,
  DRAFTS_CHANGED,
  DRAFTS_URL,
  type AudioChanged,
  type Draft,
  type DraftsChanged,
} from "@/types/draft";

/**
 * The Drafts on disk, kept current by the dev server. `onSaved` runs once a
 * new or reworked Draft is in the list. Both callbacks must be stable.
 */
export function useDrafts(
  onSaved: (saved: NonNullable<DraftsChanged["saved"]>) => void,
  onAudioChanged: (file: string) => void,
) {
  const [drafts, setDrafts] = useState<readonly Draft[]>([]);
  const [error, setError] = useState<string>();

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(DRAFTS_URL);
      if (!response.ok) throw new Error(response.statusText);
      setDrafts((await response.json()) as Draft[]);
      setError(undefined);
    } catch (cause) {
      setError(`Drafts could not be listed: ${String(cause)}`);
    }
  }, []);

  useEffect(() => {
    const draftsChanged = ({ saved }: DraftsChanged) => {
      void refresh().then(() => {
        if (saved) onSaved(saved);
      });
    };
    const audioChanged = ({ file }: AudioChanged) => onAudioChanged(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- set after a fetch
    void refresh();
    import.meta.hot?.on(DRAFTS_CHANGED, draftsChanged);
    import.meta.hot?.on(AUDIO_CHANGED, audioChanged);
    return () => {
      import.meta.hot?.off(DRAFTS_CHANGED, draftsChanged);
      import.meta.hot?.off(AUDIO_CHANGED, audioChanged);
    };
  }, [refresh, onSaved, onAudioChanged]);

  return { drafts, error };
}
