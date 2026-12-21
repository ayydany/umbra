import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function paths(mode: string) {
  vi.stubEnv("NODE_ENV", mode);
  const { default: routes } = await import("./routes");
  return routes.map((route) => route.path);
}

it("has the Workbench in development only", async () => {
  expect(await paths("development")).toContain("workbench");
  vi.resetModules();
  expect(await paths("production")).not.toContain("workbench");
});
