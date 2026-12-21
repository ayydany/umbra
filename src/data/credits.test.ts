import { expect, it } from "vitest";

import { credits, recordings } from "./credits";

it("lists each recording once, however many files use it", () => {
  const sources = recordings.map((recording) => recording.source);
  expect(sources).toHaveLength(new Set(sources).size);
  expect(new Set(sources)).toEqual(new Set(credits.map((c) => c.source)));
});
