// @vitest-environment node
import { expect, it } from "vitest";

import { parseDraftPath } from "./workbench-plugin";

it("reads a Draft's Soundscape, sound and version from its path", () => {
  expect(parseDraftPath("lovecraftian-dredge/it-rises/v2.wav")).toEqual({
    soundscape: "lovecraftian-dredge",
    sound: "it-rises",
    version: "v2",
  });
  expect(parseDraftPath("dredge/it-rises/v1.5.wav")?.version).toBe("v1.5");
});

it.each(["v1.wav", "dredge/v1.wav", "dredge/it-rises/layers/v1.wav"])(
  "ignores %s, which is not a Draft",
  (path) => {
    expect(parseDraftPath(path)).toBeUndefined();
  },
);
