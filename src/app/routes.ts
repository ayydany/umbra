import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("./routes/home.tsx"),
  route("s/:slug", "./routes/soundscape.tsx"),
  route("credits", "./routes/credits.tsx"),
  // For auditioning sounds while they are made; only `pnpm dev` has it.
  ...(process.env.NODE_ENV === "development"
    ? [route("workbench", "./routes/workbench.tsx")]
    : []),
] satisfies RouteConfig;
