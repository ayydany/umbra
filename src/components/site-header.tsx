import type { ReactNode } from "react";
import { Link, useMatch } from "react-router";

/** `nowPlaying` sits on the right, so the current Soundscape is one click away. */
export function SiteHeader({ nowPlaying }: { nowPlaying?: ReactNode }) {
  return (
    <header className="site-header border-border border-b py-5">
      <div className="mx-auto flex w-[min(1120px,calc(100%-2rem))] items-center justify-between gap-6">
        <Link
          className="text-text font-brand text-3xl leading-none font-bold no-underline"
          to="/"
        >
          Umbra
        </Link>
        <div className="recedes flex min-w-0 items-center gap-4">
          {import.meta.env.DEV && <WorkbenchLink />}
          {nowPlaying}
        </div>
      </div>
    </header>
  );
}

/** Opens the Workbench on the Soundscape being viewed. Development only. */
function WorkbenchLink() {
  const slug = useMatch("/s/:slug")?.params.slug;
  return (
    <Link
      to={slug ? `/workbench?soundscape=${slug}` : "/workbench"}
      className="text-subtext text-sm font-semibold no-underline hover:underline"
    >
      Workbench
    </Link>
  );
}
