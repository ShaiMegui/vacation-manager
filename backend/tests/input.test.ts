import { describe, expect, it } from "vitest";
import { call, createUser } from "./helpers";

const dates = { startDate: "2027-04-11", endDate: "2027-04-12" };

describe("hostile input", () => {
  it("refuses the null character, which PostgreSQL cannot store", async () => {
    const { status, body } = await call("POST", "/vacation-requests", {
      as: await createUser(),
      body: { ...dates, reason: "a\0b" },
    });
    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_JSON");
    const login = await call("POST", "/auth/login", { body: { email: "a\0b", password: "x" } });
    expect(login.status).toBe(400);
  });

  it("refuses an oversized body before reading it", async () => {
    const { status, body } = await call("POST", "/auth/login", {
      body: { email: "noa@example.com", password: "x".repeat(100_000) },
    });
    expect(status).toBe(413);
    expect(body.error.code).toBe("BODY_TOO_LARGE");
  });

  it.each([
    ["email", { email: "a".repeat(255), password: "x" }],
    ["password", { email: "noa@example.com", password: "x".repeat(73) }],
  ])("refuses an endless %s at sign in", async (field, body) => {
    const response = await call("POST", "/auth/login", { body });
    expect(response.status).toBe(400);
    expect(response.body.error.message).toContain(field);
  });
});
