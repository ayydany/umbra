import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type LinksFunction,
} from "react-router";

import { SiteLook } from "@/components/look/site-look";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { NowPlaying, PlayerProvider, usePlayer } from "@/features/player";

import type { Route } from "./+types/root";
import stylesheet from "../styles/global.css?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#11111b" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <PlayerProvider>
      <PlayingLook />
      <div className="flex min-h-dvh flex-col">
        <SiteHeader nowPlaying={<NowPlaying />} />
        <main className="mx-auto w-[min(1120px,calc(100%-2rem))] flex-1 py-10">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </PlayerProvider>
  );
}

/** The site wears the look of what is playing or paused, on every page. */
function PlayingLook() {
  const { player, current, status } = usePlayer();
  return (
    <SiteLook
      soundscape={current}
      paused={status === "paused"}
      onCue={player.onCue}
    />
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-[min(1120px,calc(100%-2rem))] flex-1 py-16">
        <h1 className="look-title m-0 text-3xl">
          {notFound ? "Nothing echoes here" : "Something went wrong"}
        </h1>
        <p className="text-subtext mt-3">
          <a className="text-mauve font-semibold" href="/">
            Back to the Soundscapes
          </a>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
