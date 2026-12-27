import { Link } from "react-router";

import { LookPanel } from "@/components/look/look-panel";
import type { Soundscape } from "@/types/soundscape";

import { usePlayer } from "../player-context";

export function SoundscapeCard({ soundscape }: { soundscape: Soundscape }) {
  const { current, status } = usePlayer();
  const isPlaying = current?.slug === soundscape.slug && status === "playing";

  return (
    <Link
      to={`/s/${soundscape.slug}`}
      className="group grid rounded-2xl no-underline transition hover:-translate-y-0.5"
    >
      <LookPanel
        soundscape={soundscape}
        className="flex min-h-64 flex-col justify-end rounded-2xl p-6"
      >
        {isPlaying && (
          <span className="bg-crust/75 absolute top-5 right-5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase">
            Playing
          </span>
        )}
        <div>
          <h2 className="m-0 text-2xl font-bold tracking-[-0.02em]">
            {soundscape.title}
          </h2>
          <p className="text-subtext mt-2 mb-0 line-clamp-3 text-sm leading-6">
            {soundscape.description}
          </p>
        </div>
      </LookPanel>
    </Link>
  );
}
