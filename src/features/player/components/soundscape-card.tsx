import { Link } from "react-router";

import { SceneBackdrop } from "@/components/scene-backdrop";
import type { Soundscape } from "@/types/soundscape";

import { usePlayer } from "../player-context";

export function SoundscapeCard({ soundscape }: { soundscape: Soundscape }) {
  const { current, status } = usePlayer();
  const isPlaying = current?.slug === soundscape.slug && status === "playing";

  return (
    <Link
      to={`/s/${soundscape.slug}`}
      data-accent={soundscape.accent}
      className="scene shadow-card group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-2xl p-6 no-underline transition hover:-translate-y-0.5"
    >
      <SceneBackdrop kind={soundscape.backdrop} />
      {isPlaying && (
        <span className="absolute top-5 right-5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
          Playing
        </span>
      )}
      <div className="relative">
        <h2 className="m-0 text-2xl font-bold tracking-[-0.02em]">
          {soundscape.title}
        </h2>
        <p className="mt-2 mb-0 line-clamp-3 text-sm leading-6 text-[#bac2de]">
          {soundscape.description}
        </p>
      </div>
    </Link>
  );
}
