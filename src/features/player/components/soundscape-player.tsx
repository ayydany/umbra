import { useId } from "react";

import { Button } from "@/components/button";
import { SceneBackdrop } from "@/components/scene-backdrop";
import { clearMix, defaultMix, saveMix, type Mix } from "@/lib/mix";
import { MUSIC_ID, type Soundscape } from "@/types/soundscape";

import { usePlayer } from "../player-context";
import { useMasterLevel, useMix } from "../use-stored";
import { PauseIcon, PlayIcon } from "./icons";
import { SleepTimer } from "./sleep-timer";

export function SoundscapePlayer({ soundscape }: { soundscape: Soundscape }) {
  const player = usePlayer();
  const mix = useMix(soundscape);
  const masterLevel = useMasterLevel();
  const isCurrent = player.current?.slug === soundscape.slug;
  const playing = isCurrent && player.status === "playing";

  function changeLevel(soundId: string, level: number) {
    saveMix(soundscape.slug, { ...mix, [soundId]: level });
    player.setLevel(soundscape, soundId, level);
  }

  function reset() {
    clearMix(soundscape.slug);
    for (const [id, level] of Object.entries(defaultMix(soundscape))) {
      player.setLevel(soundscape, id, level);
    }
  }

  return (
    <div data-accent={soundscape.accent} className="grid gap-6">
      <section className="scene shadow-card relative overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-14">
        <SceneBackdrop kind={soundscape.backdrop} />
        <div className="relative flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h1 className="m-0 text-4xl font-bold tracking-[-0.03em] sm:text-5xl">
              {soundscape.title}
            </h1>
            <p className="mt-4 mb-0 leading-7 text-[#bac2de]">
              {soundscape.description}
            </p>
          </div>
          <button
            type="button"
            className="scene-glow grid h-24 w-24 shrink-0 cursor-pointer place-items-center rounded-full text-[#11111b] shadow-[0_0_60px_var(--scene)] transition hover:scale-105"
            style={{ background: "var(--scene)" }}
            aria-label={playing ? "Pause" : "Play"}
            onClick={() =>
              void (playing ? player.pause() : player.play(soundscape))
            }
          >
            {playing ? (
              <PauseIcon className="h-10 w-10" />
            ) : (
              <PlayIcon className="ml-1 h-10 w-10" />
            )}
          </button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="border-border bg-card shadow-card grid gap-4 rounded-2xl border px-5 py-4">
          <Slider
            label="Volume"
            value={masterLevel}
            onChange={player.setMasterLevel}
          />
          {soundscape.music && (
            <Slider
              label="Music"
              value={mix[MUSIC_ID] ?? 0}
              onChange={(level) => changeLevel(MUSIC_ID, level)}
            />
          )}
        </section>
        <section className="border-border bg-card shadow-card rounded-2xl border px-5 py-4">
          <SleepTimer />
        </section>
      </div>

      <details className="group border-border bg-card shadow-card rounded-2xl border">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 font-bold [&::-webkit-details-marker]:hidden">
          Advanced
          <svg
            className="text-subtext h-5 w-5 transition group-open:rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="border-border border-t px-6 pt-4 pb-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="m-0 text-lg font-bold">Mix</h2>
            <Button variant="secondary" onClick={reset}>
              Reset
            </Button>
          </div>
          <SliderGroup
            title="Always there"
            sounds={soundscape.beds}
            mix={mix}
            onChange={changeLevel}
          />
          <SliderGroup
            title="Now and then"
            sounds={soundscape.events}
            mix={mix}
            onChange={changeLevel}
          />
        </div>
      </details>
    </div>
  );
}

function SliderGroup({
  title,
  sounds,
  mix,
  onChange,
}: {
  title: string;
  sounds: readonly { id: string; label: string }[];
  mix: Mix;
  onChange: (id: string, level: number) => void;
}) {
  if (sounds.length === 0) return null;
  return (
    <div className="mt-6">
      <h3 className="text-subtext m-0 mb-3 text-xs font-semibold tracking-widest uppercase">
        {title}
      </h3>
      <div className="grid gap-4">
        {sounds.map((sound) => (
          <Slider
            key={sound.id}
            label={sound.label}
            value={mix[sound.id] ?? 0}
            onChange={(level) => onChange(sound.id, level)}
          />
        ))}
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between text-sm">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <span className="text-subtext tabular-nums">
          {Math.round(value * 100)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
      />
    </div>
  );
}
