import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("./routes/home.tsx"),
  route("s/:slug", "./routes/soundscape.tsx"),
  route("credits", "./routes/credits.tsx"),
] satisfies RouteConfig;
