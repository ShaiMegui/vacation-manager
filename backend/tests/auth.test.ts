import { hash } from "bcryptjs";
import { sign } from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";
import { config } from "../src/config";
import { call, createUser, createValidator } from "./helpers";

describe("sign in", () => {
  it("returns the user and an HttpOnly cookie, never the token or the hash", async () => {
    await createUser({ email: "noa@example.com", passwordHash: await hash("secret", 4) });

    const { status, body, headers } = await call("POST", "/auth/login", {
      body: { email: " Noa@Example.com ", password: "secret" },
    });

    expect(status).toBe(200);
    expect(body.user.email).toBe("noa@example.com");
    expect(Object.keys(body.user).sort()).toEqual(["email", "firstName", "id", "lastName", "role"]);
    const cookie = String(headers["Set-Cookie"]);
    expect(cookie).toMatch(/^session=.+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=28800; Secure$/);
    const token = cookie.split(";")[0].replace("session=", "");
    expect(JSON.stringify(body)).not.toContain(token);

    const me = await call("GET", "/me", { headers: { cookie: `theme=x; session=${token}` } });
    expect(me.body.email).toBe("noa@example.com");
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await createUser({ email: "noa@example.com", passwordHash: await hash("secret", 4) });
    const wrongPassword = await call("POST", "/auth/login", {
      body: { email: "noa@example.com", password: "nope" },
    });
    const unknownEmail = await call("POST", "/auth/login", {
      body: { email: "who@example.com", password: "nope" },
    });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(unknownEmail).toEqual(wrongPassword);
  });

  it("refuses an empty form", async () => {
    const { status, body } = await call("POST", "/auth/login", { body: {} });
    expect(status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("only sends the cookie over HTTPS, except in development", async () => {
    config.isDevelopment = true;
    const { headers } = await call("POST", "/auth/logout", { body: {} });
    config.isDevelopment = false;
    expect(headers["Set-Cookie"]).not.toContain("Secure");
  });

  it("clears the cookie on sign out", async () => {
    const { headers } = await call("POST", "/auth/logout", { body: {} });
    expect(headers["Set-Cookie"]).toMatch(/^session=;.*Max-Age=0; Secure$/);
  });
});

describe("protected routes", () => {
  const anyId = "7f3c1f7e-0d0a-4a53-9d5f-0c1f0a3b2c1d";

  it.each([
    ["GET", "/me"],
    ["GET", "/me/balance"],
    ["GET", "/users"],
    ["GET", "/vacation-requests"],
    ["POST", "/vacation-requests"],
    ["GET", "/vacation-requests/mine"],
    ["GET", `/vacation-requests/${anyId}`],
    ["PATCH", `/vacation-requests/${anyId}`],
    ["POST", `/vacation-requests/${anyId}/cancel`],
    ["GET", `/vacation-requests/${anyId}/history`],
    ["POST", `/vacation-requests/${anyId}/approve`],
    ["POST", `/vacation-requests/${anyId}/reject`],
    ["GET", "/calendar"],
    ["GET", "/calendar/coverage"],
    ["GET", "/notifications"],
    ["POST", `/notifications/${anyId}/read`],
  ])("%s %s needs a session", async (method, path) => {
    const { status, body } = await call(method, path);
    expect(status).toBe(401);
    expect(body.error.code).toBe("NOT_AUTHENTICATED");
  });

  it.each([
    ["GET", "/users"],
    ["GET", "/vacation-requests"],
    ["POST", `/vacation-requests/${anyId}/approve`],
    ["POST", `/vacation-requests/${anyId}/reject`],
    ["GET", "/calendar/coverage"],
  ])("%s %s is closed to requesters", async (method, path) => {
    const { status, body } = await call(method, path, { as: await createUser() });
    expect(status).toBe(403);
    expect(body.error.code).toBe("VALIDATOR_ONLY");
  });

  it("refuses an expired session", async () => {
    const user = await createUser();
    vi.setSystemTime(new Date("2027-04-03T20:00:00Z"));
    const { createSessionCookie } = await import("../src/lib/session");
    const cookie = createSessionCookie({ userId: user.id, role: user.role }).split(";")[0];
    vi.setSystemTime(new Date("2027-04-04T09:00:00Z"));
    const { status, body } = await call("GET", "/me", { headers: { cookie } });
    expect(status).toBe(401);
    expect(body.error.code).toBe("SESSION_EXPIRED");
  });

  it("refuses a token signed with another key", async () => {
    const user = await createUser();
    const forged = sign({ userId: user.id, role: "VALIDATOR" }, "another-key");
    const { status } = await call("GET", "/users", { headers: { cookie: `session=${forged}` } });
    expect(status).toBe(401);
  });

  it("refuses a write that is not JSON, as a form on another site would send", async () => {
    const { status, body } = await call("POST", "/vacation-requests", {
      as: await createValidator(),
      headers: { "content-type": "application/x-www-form-urlencoded" },
    });
    expect(status).toBe(415);
    expect(body.error.code).toBe("JSON_REQUIRED");
  });

  it("answers 404 for an unknown route", async () => {
    const { status, body } = await call("GET", "/nope");
    expect(status).toBe(404);
    expect(body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
