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
      <section className="mb-10 max-w-2xl">
        <h1 className="m-0 text-4xl font-bold tracking-[-0.03em]">
          Somewhere else to be
        </h1>
        <p className="text-subtext mt-3 mb-0 text-lg leading-7">
          Ambient scenes that never loop the same way twice. Pick one, press
          play, and tune the mix to taste.
        </p>
      </section>
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {soundscapes.map((soundscape) => (
          <SoundscapeCard key={soundscape.slug} soundscape={soundscape} />
        ))}
      </div>
    </>
  );
}
