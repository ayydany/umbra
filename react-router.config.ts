import type { Config } from "@react-router/dev/config";

import { soundscapes } from "./src/data/soundscapes";

export default {
  appDirectory: "src/app",
  prerender: {
    paths: [
      "/",
      "/credits",
      ...soundscapes.map((soundscape) => `/s/${soundscape.slug}`),
    ],
  },
  ssr: false,
} satisfies Config;
