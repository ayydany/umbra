import { Link } from "react-router";

import { LookBackdrop } from "@/components/look";
import type { Soundscape } from "@/types/soundscape";

import { usePlayer } from "../player-context";

export function SoundscapeCard({ soundscape }: { soundscape: Soundscape }) {
  const { current, status } = usePlayer();
  const isPlaying = current?.slug === soundscape.slug && status === "playing";

  return (
    <Link
      to={`/s/${soundscape.slug}`}
      data-look={soundscape.look}
      data-accent={soundscape.accent}
      className="look-panel shadow-card group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-2xl p-6 no-underline hover:-translate-y-0.5"
    >
      <LookBackdrop look={soundscape.look} />
      {isPlaying && (
        <span className="bg-crust/75 absolute top-5 right-5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase">
          Playing
        </span>
      )}
      <div className="relative">
        <h2 className="m-0 text-2xl font-bold tracking-[-0.02em]">
          {soundscape.title}
        </h2>
        <p className="text-subtext mt-2 mb-0 line-clamp-3 text-sm leading-6">
          {soundscape.description}
        </p>
      </div>
    </Link>
  );
}
