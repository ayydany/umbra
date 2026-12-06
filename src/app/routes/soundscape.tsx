import { findSoundscape } from "@/data/soundscapes";
import { SoundscapePlayer } from "@/features/player";

import type { Route } from "./+types/soundscape";

/** Runs at build time only: every Soundscape's page is pre-built. */
export function loader({ params }: Route.LoaderArgs) {
  if (!findSoundscape(params.slug)) {
    throw new Error(`No Soundscape called ${params.slug}`);
  }
  return { slug: params.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const soundscape = loaderData && findSoundscape(loaderData.slug);
  if (!soundscape) return [{ title: "Not found · Umbra" }];
  return [
    { title: `${soundscape.title} · Umbra` },
    { name: "description", content: soundscape.description },
  ];
}

export default function SoundscapeRoute({ loaderData }: Route.ComponentProps) {
  const soundscape = findSoundscape(loaderData.slug)!;
  return <SoundscapePlayer key={soundscape.slug} soundscape={soundscape} />;
}
