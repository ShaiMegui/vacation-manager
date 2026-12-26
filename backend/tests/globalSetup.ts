import { execFileSync } from "node:child_process";
import type { TestProject } from "vitest/node";

/** Rebuilds the test database from the real migrations, so they are tested too. */
export default function setup(project: TestProject): void {
  const typeorm = (...args: string[]) =>
    execFileSync(
      "node",
      ["-r", "ts-node/register", "./node_modules/typeorm/cli.js", ...args, "-d", "src/db/dataSource.ts"],
      {
        env: { ...process.env, ...project.config.env },
        stdio: ["ignore", "ignore", "inherit"],
      },
    );
  typeorm("schema:drop");
  typeorm("migration:run");
}
