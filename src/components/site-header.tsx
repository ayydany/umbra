import type { ReactNode } from "react";
import { Link } from "react-router";

/** `nowPlaying` sits on the right, so the current Soundscape is one click away. */
export function SiteHeader({ nowPlaying }: { nowPlaying?: ReactNode }) {
  return (
    <header className="border-border border-b py-5">
      <div className="mx-auto flex w-[min(1120px,calc(100%-2rem))] items-center justify-between gap-6">
        <Link
          className="text-text text-lg font-extrabold tracking-[-0.04em] no-underline"
          to="/"
        >
          Umbra
        </Link>
        {nowPlaying}
      </div>
    </header>
  );
}
