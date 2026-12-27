import { soundscapes } from "@/data/soundscapes";
import { SoundscapeCard } from "@/features/player";

export const meta = () => [
  { title: "Umbra" },
  {
    name: "description",
    content:
      "Endless ambient Soundscapes for working, reading and sleeping, from a wizard's dungeon to a boat above something vast.",
  },
];

export default function Home() {
  return (
    <>
      <h1 className="look-title mt-0 mb-10 text-4xl">Somewhere else to be</h1>
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {soundscapes.map((soundscape) => (
          <SoundscapeCard key={soundscape.slug} soundscape={soundscape} />
        ))}
      </div>
    </>
  );
}
