import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "./tests/globalSetup.ts",
    setupFiles: "./tests/setup.ts",
    // Every file uses the same test database.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/vacation_manager_test",
      JWT_SECRET: "test-only-secret-with-enough-characters",
      TIMEZONE: "Asia/Jerusalem",
      WEEKEND_DAYS: "5,6",
    },
  },
});
