import { useEffect, useState } from "react";

import type { OnCue } from "@/types/cue";
import type { Soundscape } from "@/types/soundscape";

import { CueContext } from "./cues";
import { LookBackdrop } from "./look-backdrop";

/** Milliseconds to fade between looks; `.site-look` in look.css matches. */
const FADE = 3000;

/** For a look on its way out: what plays next is not its to show. */
const noCues: OnCue = () => () => {};

type Worn = Pick<Soundscape, "slug" | "look" | "accent">;

/**
 * Dresses the whole website in a Soundscape's look: its colours on every
 * page, and its picture behind them. Changing the Soundscape fades from one
 * look to the next, and `undefined` fades back to the plain site.
 *
 * Parts of the picture move with the Events that `onCue` announces. They hold
 * still while `paused`, to carry on with the sound.
 */
export function SiteLook({
  soundscape,
  paused = false,
  onCue,
}: {
  soundscape: Worn | undefined;
  paused?: boolean;
  onCue: OnCue;
}) {
  // The look being worn, and any still fading out beneath it.
  const [layers, setLayers] = useState<readonly Worn[]>([]);
  if (soundscape && !layers.some(({ slug }) => slug === soundscape.slug)) {
    setLayers([...layers, soundscape]);
  }

  const slug = soundscape?.slug;
  useEffect(() => {
    const timer = setTimeout(
      () => setLayers((all) => all.filter((layer) => layer.slug === slug)),
      FADE,
    );
    return () => clearTimeout(timer);
  }, [slug]);

  const look = soundscape?.look;
  const accent = soundscape?.accent;
  useEffect(() => {
    if (!look || !accent) return;
    // On <html>, so that scrollbars and overscroll are dressed as well.
    const { dataset } = document.documentElement;
    dataset.look = look;
    dataset.accent = accent;
    return () => {
      delete dataset.look;
      delete dataset.accent;
    };
  }, [look, accent]);

  return layers.map((layer) => (
    <div
      key={layer.slug}
      className="site-look"
      data-look={layer.look}
      data-accent={layer.accent}
      data-leaving={layer.slug === slug ? undefined : ""}
      data-paused={paused ? "" : undefined}
    >
      <CueContext value={layer.slug === slug ? onCue : noCues}>
        <LookBackdrop look={layer.look} />
      </CueContext>
    </div>
  ));
}
