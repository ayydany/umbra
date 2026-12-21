import type { Version } from "../catalog";

/** What ships today and each Draft, numbered to match the keyboard. */
export function VersionList({
  versions,
  selected,
  playing,
  onPlay,
}: {
  versions: readonly Version[];
  selected: string;
  playing: string | undefined;
  onPlay: (version: Version) => void;
}) {
  return (
    <ol className="m-0 grid list-none gap-2 p-0">
      {versions.map((version, i) => (
        <li key={version.key}>
          <button
            type="button"
            aria-current={version.key === selected}
            onClick={() => onPlay(version)}
            className="border-border hover:bg-surface aria-[current=true]:border-accent flex w-full cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 text-left text-sm"
          >
            <kbd className="text-subtext w-4">{i < 9 ? i + 1 : ""}</kbd>
            <span className="flex-1 font-semibold">{version.label}</span>
            {version.key === playing && (
              <span className="text-accent text-xs font-semibold">Playing</span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                version.isDraft
                  ? "bg-accent/15 text-accent"
                  : "bg-text/10 text-subtext"
              }`}
            >
              {version.isDraft ? "Draft" : "Shipped"}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
