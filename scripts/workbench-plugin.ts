/**
 * The dev server's half of the Workbench (`/workbench`): lists the Drafts in
 * `audio-src/_drafts/<soundscape>/<sound-id>/<version>.wav`, serves them
 * encoded exactly as `prepare-audio` would, and tells the page when a Draft
 * or a prepared file changes. It never runs in a build.
 */
import { createHash } from "node:crypto";
import { existsSync, type Stats } from "node:fs";
import { mkdir, readdir, readFile, rename, stat } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { extname, join, relative, sep } from "node:path";

import type { Plugin, ViteDevServer } from "vite";

import {
  AUDIO_CHANGED,
  DRAFTS_CHANGED,
  DRAFTS_URL,
  type AudioChanged,
  type Draft,
  type DraftsChanged,
} from "../src/types/draft.ts";

type Encoder = typeof import("./encode-audio.ts");

const DRAFTS = "audio-src/_drafts";
const PREPARED = "public/audio";
const ENCODER = "scripts/encode-audio.ts";
const CACHE = "node_modules/.cache/umbra-workbench";
const AUDIO_URL = "/@workbench/audio/";
/** A file still being written keeps changing; wait until it goes quiet. */
const SETTLE_MS = 400;

/** A Draft on disk, and where its encoded copy goes. */
type Found = { draft: Draft; input: string; key: string; output: string };

/**
 * Splits a path under `audio-src/_drafts` into the Draft it holds, or
 * undefined if it isn't one.
 */
export function parseDraftPath(path: string) {
  const [soundscape, sound, name, ...rest] = path.split(/[\\/]/);
  if (!soundscape || !sound || !name || rest.length > 0) return undefined;
  if (name.startsWith(".")) return undefined;
  const version = name.slice(0, name.length - extname(name).length);
  return { soundscape, sound, version };
}

export function workbench(): Plugin {
  return {
    name: "umbra:workbench",
    apply: "serve",
    configureServer(server) {
      const drafts = new Drafts(server);
      watch(server, drafts);
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? "").split("?")[0]!;
        if (path === DRAFTS_URL) {
          drafts.list().then(
            (found) =>
              sendJson(
                response,
                found.map((f) => f.draft),
              ),
            (error: unknown) => fail(server, response, error),
          );
        } else if (path.startsWith(AUDIO_URL)) {
          drafts.encoded(path).then(
            (audio) => {
              if (!audio) {
                response.statusCode = 404;
                response.statusMessage = "That Draft has changed or gone";
                response.end();
                return;
              }
              response.setHeader("Content-Type", "audio/webm");
              response.end(audio);
            },
            (error: unknown) => fail(server, response, error),
          );
        } else {
          next();
        }
      });
    },
  };
}

class Drafts {
  private readonly encoding = new Map<string, Promise<void>>();
  private readonly lengths = new Map<string, Promise<number>>();

  constructor(private readonly server: ViteDevServer) {}

  /** Loaded through Vite, so an edited EQ applies without a restart. */
  private encoder(): Promise<Encoder> {
    return this.server.ssrLoadModule(`/${ENCODER}`) as Promise<Encoder>;
  }

  async list(): Promise<Found[]> {
    const root = join(this.server.config.root, DRAFTS);
    if (!existsSync(root)) return [];
    const encoder = await this.encoder();
    const paths = (await readdir(root, { recursive: true })).filter((path) =>
      encoder.isRecording(path),
    );
    const found = await Promise.all(
      paths.map((path) => this.find(root, path, encoder)),
    );
    return found
      .filter((entry) => entry !== undefined)
      .sort((a, b) =>
        a.draft.url.localeCompare(b.draft.url, "en", { numeric: true }),
      );
  }

  private async find(
    root: string,
    path: string,
    encoder: Encoder,
  ): Promise<Found | undefined> {
    const parsed = parseDraftPath(path);
    if (!parsed) return undefined;
    const input = join(root, path);
    // It may have been deleted since the folder was read.
    const info = await stat(input).catch(() => undefined);
    if (!info?.isFile()) return undefined;
    const key = `${parsed.soundscape}/${parsed.sound}/${parsed.version}`;
    const hash = createHash("sha256")
      .update([path, info.mtimeMs, info.size, encoder.tuning(key)].join("\n"))
      .digest("hex")
      .slice(0, 16);
    const seconds = await this.length(input, info, encoder);
    return {
      input,
      key,
      output: join(this.server.config.root, CACHE, `${hash}.webm`),
      draft: {
        ...parsed,
        url: `${AUDIO_URL}${key.split("/").map(encodeURIComponent).join("/")}/${hash}.webm`,
        isLong: seconds >= encoder.EVENT_MAX_SECONDS,
      },
    };
  }

  private length(input: string, info: Stats, encoder: Encoder) {
    const id = `${input}\n${info.mtimeMs}\n${info.size}`;
    let length = this.lengths.get(id);
    if (!length) {
      // An unreadable file is still listed: playing it shows the error.
      length = encoder.duration(input).catch(() => 0);
      this.lengths.set(id, length);
    }
    return length;
  }

  /** The encoded Draft at `url`, encoding it first if need be. */
  async encoded(url: string): Promise<Buffer | undefined> {
    // Matching a listed URL also keeps requests inside the drafts folder.
    const found = (await this.list()).find((entry) => entry.draft.url === url);
    if (!found) return undefined;
    await this.encode(found);
    return readFile(found.output);
  }

  private async encode({ input, output, key }: Found) {
    if (existsSync(output)) return;
    let job = this.encoding.get(output);
    if (!job) {
      job = (async () => {
        await mkdir(join(output, ".."), { recursive: true });
        // Renamed once complete, so a failed encode is never served.
        const partial = `${output}.partial`;
        await (await this.encoder()).encode(input, partial, key);
        await rename(partial, output);
      })().finally(() => this.encoding.delete(output));
      this.encoding.set(output, job);
    }
    return job;
  }
}

/** Tells the page about saved Drafts, retuned EQ and prepared files. */
function watch(server: ViteDevServer, drafts: Drafts) {
  const { root, logger } = server.config;
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const announceDrafts = (data: DraftsChanged) =>
    server.ws.send({ type: "custom", event: DRAFTS_CHANGED, data });

  async function saved(path: string) {
    const draft = parseDraftPath(path);
    if (!draft) return;
    const match = (await drafts.list()).find(
      ({ draft: d }) =>
        d.soundscape === draft.soundscape &&
        d.sound === draft.sound &&
        d.version === draft.version,
    );
    if (!match) return;
    // Encoded before the page hears of it, so it plays without a wait. The
    // page asks again if this fails, and shows why.
    await drafts.encoded(match.draft.url).catch(() => undefined);
    announceDrafts({ saved: draft });
  }

  server.watcher.on("all", (event, file) => {
    const path = relative(root, file);
    const under = (dir: string) =>
      path.startsWith(dir.split("/").join(sep) + sep);
    if (!under(DRAFTS) && !under(PREPARED) && path !== ENCODER) return;
    if (event === "addDir" || event === "unlinkDir") return;

    clearTimeout(timers.get(path));
    timers.set(
      path,
      setTimeout(() => {
        timers.delete(path);
        if (under(PREPARED)) {
          const data: AudioChanged = {
            file: relative(PREPARED, path).split(sep).join("/"),
          };
          server.ws.send({ type: "custom", event: AUDIO_CHANGED, data });
        } else if (under(DRAFTS) && event !== "unlink") {
          saved(relative(DRAFTS, path)).catch((error: unknown) =>
            logger.error(`Workbench: ${message(error)}`),
          );
        } else {
          announceDrafts({});
        }
      }, SETTLE_MS),
    );
  });
}

function sendJson(response: ServerResponse, body: unknown) {
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(body));
}

function fail(server: ViteDevServer, response: ServerResponse, error: unknown) {
  server.config.logger.error(`Workbench: ${message(error)}`);
  response.statusCode = 500;
  // The page shows this line; headers allow only plain printable characters.
  const line = message(error).trim().split("\n").at(-1)!;
  response.statusMessage = line
    .replaceAll(`${server.config.root}/`, "")
    .replace(/[^\x20-\x7e]/g, "?");
  response.end();
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
