import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "react-router";

import { Button } from "@/components/button";
import { findSoundscape, soundscapes } from "@/data/soundscapes";
import {
  DEFAULT_MASTER_LEVEL,
  loadMasterLevel,
  saveMasterLevel,
  subscribe,
} from "@/lib/mix";
import type { Draft } from "@/types/draft";

import { SETTINGS, type Setting } from "../auditioner";
import {
  catalog,
  draftKey,
  fileOf,
  type Sound,
  type Version,
} from "../catalog";
import { DEFAULT_PINS, PINS, rollWith, type Pins } from "../rolls";
import { audioCode, useAudition } from "../use-audition";
import { useDrafts } from "../use-drafts";
import { Choice } from "./choice";
import { SoundList } from "./sound-list";
import { VersionList } from "./version-list";

const SETTING_LABELS: Record<Setting, string> = {
  dry: "Dry",
  room: "In the room",
  full: "Full Soundscape",
};
const PIN_LABELS: Record<keyof Pins, string> = {
  gain: "Loudness",
  pitch: "Pitch",
  pan: "Pan",
};

/**
 * Auditions any Bed, Event or Draft on demand, and replays what is selected
 * whenever it changes on disk. The selection lives in the URL, so a link
 * opens straight on a sound. `onPlay` runs before anything sounds.
 */
export function Workbench({ onPlay }: { onPlay: () => void }) {
  const [params, setParams] = useSearchParams();
  const [setting, setSetting] = useState<Setting>("room");
  const [pins, setPins] = useState(DEFAULT_PINS);
  const [auto, setAuto] = useState(true);
  /** Counts changes to prepared files, whose names stay the same. */
  const [revisions, setRevisions] = useState<Record<string, number>>({});
  const audition = useAudition();
  const { forget } = audition;

  const select = useCallback(
    (soundscape: string, sound?: string, version?: string) =>
      setParams(
        {
          soundscape,
          ...(sound && { sound }),
          ...(version && { version }),
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );

  const onSaved = useCallback(
    (saved: Pick<Draft, "soundscape" | "sound" | "version">) => {
      if (auto && findSoundscape(saved.soundscape)) {
        select(saved.soundscape, saved.sound, draftKey(saved.version));
      }
    },
    [auto, select],
  );
  const onAudioChanged = useCallback(
    (file: string) => {
      forget(file);
      setRevisions((now) => ({ ...now, [file]: (now[file] ?? 0) + 1 }));
    },
    [forget],
  );
  const { drafts, error: draftsError } = useDrafts(onSaved, onAudioChanged);

  const soundscape =
    findSoundscape(params.get("soundscape") ?? "") ?? soundscapes[0]!;
  const sounds = catalog(soundscape, drafts);
  const sound = sounds.find((s) => s.id === params.get("sound")) ?? sounds[0]!;
  const version =
    sound.versions.find((v) => v.key === params.get("version")) ??
    sound.versions[0]!;
  /** Whether this is what was asked for, not a stand-in for a Draft now gone. */
  const isSelected =
    (params.get("sound") ?? sound.id) === sound.id &&
    (params.get("version") ?? version.key) === version.key;

  /** Changes whenever the version would sound different. */
  const signatureOf = (v: Version) => {
    const file = fileOf(v.playable);
    return JSON.stringify([v.playable, file && revisions[file]]);
  };
  const signature = signatureOf(version);
  const code = audioCode();
  const heard = useRef<{ signature: string; code: unknown }>(undefined);

  function play(v: Version, options: { setting?: Setting; pins?: Pins } = {}) {
    heard.current = { signature: signatureOf(v), code };
    onPlay();
    const { playable } = v;
    void audition.play({
      key: v.key,
      soundscape,
      playable,
      setting: options.setting ?? setting,
      roll:
        playable.kind === "event"
          ? rollWith(playable.event, options.pins ?? pins)
          : { gain: 0, pitch: 1, pan: 0 },
    });
  }

  // Replays the selected version when its file, data or Synth code changes.
  const onChanged = useEffectEvent(() => {
    if (!isSelected) return;
    const last = heard.current;
    heard.current = { signature, code };
    if (!last || !auto || !audition.armed) return;
    if (last.signature === signature && last.code === code) return;
    play(version);
  });
  useEffect(() => onChanged(), [signature, code, isSelected]);

  function choose(s: Sound, v: Version) {
    select(soundscape.slug, s.id, v.key);
    play(v);
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const numbered = sound.versions[Number(event.key) - 1];
    if (event.key === " ") event.preventDefault();
    if (event.repeat) return;
    if (event.key === " ") play(version);
    else if (event.key === "Escape") audition.stop();
    else if (numbered) {
      // Or the focus ring stays on whichever version was clicked last.
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      choose(sound, numbered);
    }
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => onKeyDown(event);
    // Otherwise Firefox also presses whichever button was clicked last.
    const up = (event: KeyboardEvent) => {
      if (event.key === " ") event.preventDefault();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const audible = audition.playing !== undefined || audition.surrounded;
  const roll =
    audition.playing?.playable.kind === "event"
      ? audition.playing.roll
      : undefined;
  const homeless = [
    ...new Set(
      drafts
        .filter((draft) => !findSoundscape(draft.soundscape))
        .map((draft) => draft.soundscape),
    ),
  ];

  return (
    <div data-accent={soundscape.accent} className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold tracking-[-0.03em]">
            Workbench
          </h1>
          <p className="text-subtext mt-1 mb-0 text-sm">
            <kbd>Space</kbd> replays, <kbd>1</kbd>–<kbd>9</kbd> switch version,{" "}
            <kbd>Esc</kbd> stops.
          </p>
        </div>
        <MasterLevel onChange={audition.setMasterLevel} />
      </header>

      {!audition.armed && (
        <p className="border-border bg-card m-0 rounded-2xl border px-5 py-4 text-sm">
          Play anything once to let this page make sound. After that, saved
          Drafts play by themselves.
        </p>
      )}
      {[draftsError, audition.error].map(
        (message) =>
          message && (
            <p
              key={message}
              role="alert"
              className="border-red text-red bg-card m-0 rounded-2xl border px-5 py-4 text-sm"
            >
              {message}
            </p>
          ),
      )}
      {homeless.length > 0 && (
        <p className="border-border bg-card m-0 rounded-2xl border px-5 py-4 text-sm">
          These Draft folders match no Soundscape: {homeless.join(", ")}
        </p>
      )}

      <Choice
        label="Soundscape"
        options={soundscapes.map((s) => ({ value: s.slug, label: s.title }))}
        value={soundscape.slug}
        onChange={(slug) => {
          audition.stop();
          select(slug);
        }}
      />

      <div className="grid items-start gap-6 md:grid-cols-[18rem_1fr]">
        <SoundList
          sounds={sounds}
          selected={sound.id}
          onSelect={(s) => choose(s, s.versions[0]!)}
        />

        <section className="border-border bg-card shadow-card grid gap-6 rounded-2xl border p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="m-0 text-xl font-bold">{sound.label}</h2>
              {version.playable.kind !== "music" && (
                <p className="text-subtext mt-1 mb-0 text-xs break-all">
                  Drafts: audio-src/_drafts/{soundscape.slug}/{sound.id}/
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                aria-pressed={auto}
                onClick={() => setAuto(!auto)}
              >
                Auto-replay: {auto ? "on" : "off"}
              </Button>
              <Button
                variant="secondary"
                disabled={!audible}
                onClick={audition.stop}
              >
                Stop
              </Button>
            </div>
          </div>

          <VersionList
            versions={sound.versions}
            selected={version.key}
            playing={audition.playing?.key}
            onPlay={(v) => choose(sound, v)}
          />

          <Choice
            label="Heard"
            options={SETTINGS.map((value) => ({
              value,
              label: SETTING_LABELS[value],
            }))}
            value={setting}
            onChange={(next) => {
              setSetting(next);
              if (audible) play(version, { setting: next });
            }}
          />

          {version.playable.kind === "event" && (
            <div className="grid gap-3">
              {(Object.keys(PIN_LABELS) as (keyof Pins)[]).map((name) => (
                <Choice
                  key={name}
                  label={PIN_LABELS[name]}
                  options={PINS.map((value) => ({ value, label: value }))}
                  value={pins[name]}
                  onChange={(pin) => {
                    const next = { ...pins, [name]: pin };
                    setPins(next);
                    if (audible) play(version, { pins: next });
                  }}
                />
              ))}
              <p className="text-subtext m-0 min-h-6 text-sm tabular-nums">
                {roll &&
                  `Playing at ${roll.gain.toFixed(1)} dB, ${roll.pitch.toFixed(2)}× speed, pan ${roll.pan.toFixed(2)}`}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** The site's own volume, so loudness is judged as listeners hear it. */
function MasterLevel({ onChange }: { onChange: (level: number) => void }) {
  const level = useSyncExternalStore(
    subscribe,
    () => loadMasterLevel(),
    () => DEFAULT_MASTER_LEVEL,
  );
  return (
    <label className="grid w-48 gap-1 text-sm font-semibold">
      Volume
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={level}
        onChange={(event) => {
          const next = Number(event.target.value);
          saveMasterLevel(next);
          onChange(next);
        }}
      />
    </label>
  );
}
