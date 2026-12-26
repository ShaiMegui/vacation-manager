import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Reads the configuration again, as a fresh process would with these variables. */
async function loadConfig(env: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return (await import("../src/config")).config;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("configuration", () => {
  it.each(["", "change-me", "x".repeat(31)])("refuses the weak signing key %j", async (key) => {
    await expect(loadConfig({ JWT_SECRET: key })).rejects.toThrow("JWT_SECRET");
  });

  it.each([
    ["development", true],
    ["production", false],
    ["", false],
  ])("with NODE_ENV %j, development is %s", async (env, isDevelopment) => {
    expect((await loadConfig({ NODE_ENV: env })).isDevelopment).toBe(isDevelopment);
  });

  it.each([
    ["postgres://localhost:5432/app", false],
    ["postgres://user:pass@127.0.0.1/app", false],
    ["postgres://user:pass@db.example.com:5432/app", true],
  ])("encrypts the connection to %s: %s", async (url, ssl) => {
    await loadConfig({ DATABASE_URL: url });
    const { dataSource } = await import("../src/db/dataSource");
    expect(dataSource.options).toMatchObject({ ssl });
  });
});

describe("seed", () => {
  it.each([
    ["without NODE_ENV=development", { NODE_ENV: "" }],
    ["on a remote database", { NODE_ENV: "development", DATABASE_URL: "postgres://db.invalid/app" }],
  ])("refuses to erase the tables %s", (_label, env) => {
    const { status, stderr } = spawnSync("node", ["-r", "ts-node/register", "src/db/seed.ts"], {
      env: { ...process.env, ...env },
      encoding: "utf8",
    });
    expect(stderr).toContain("The seed erases every table");
    expect(status).toBe(1);
  });
});
