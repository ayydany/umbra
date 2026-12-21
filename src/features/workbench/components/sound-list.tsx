import type { Sound } from "../catalog";

const GROUPS = [
  { kind: "bed", title: "Beds" },
  { kind: "event", title: "Events" },
  { kind: "music", title: "Music" },
] as const;

/** A Soundscape's Beds, Events and Music, with how many Drafts each has. */
export function SoundList({
  sounds,
  selected,
  onSelect,
}: {
  sounds: readonly Sound[];
  selected: string;
  onSelect: (sound: Sound) => void;
}) {
  return (
    <nav
      aria-label="Sounds"
      className="border-border bg-card shadow-card grid gap-4 rounded-2xl border p-4"
    >
      {GROUPS.filter(({ kind }) =>
        sounds.some((sound) => sound.kind === kind),
      ).map(({ kind, title }) => (
        <div key={kind}>
          <h2 className="text-subtext m-0 mb-2 px-3 text-xs font-semibold tracking-widest uppercase">
            {title}
          </h2>
          {sounds
            .filter((sound) => sound.kind === kind)
            .map((sound) => (
              <SoundButton
                key={sound.id}
                sound={sound}
                isSelected={sound.id === selected}
                onClick={() => onSelect(sound)}
              />
            ))}
        </div>
      ))}
    </nav>
  );
}

function SoundButton({
  sound,
  isSelected,
  onClick,
}: {
  sound: Sound;
  isSelected: boolean;
  onClick: () => void;
}) {
  const drafts = sound.versions.filter((version) => version.isDraft).length;
  return (
    <button
      type="button"
      aria-current={isSelected}
      onClick={onClick}
      className="hover:bg-surface aria-[current=true]:bg-surface flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm aria-[current=true]:font-bold"
    >
      {sound.label}
      <span className="text-accent text-xs font-semibold whitespace-nowrap">
        {sound.isNew && "new, "}
        {drafts > 0 && `${drafts} ${drafts === 1 ? "Draft" : "Drafts"}`}
      </span>
    </button>
  );
}
