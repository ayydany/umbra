import tailwindcss from "@tailwindcss/vite";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

import { workbench } from "./scripts/workbench-plugin.ts";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), workbench()],
  resolve: {
    tsconfigPaths: true,
  },
});
