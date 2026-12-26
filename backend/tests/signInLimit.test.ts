import { hash } from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { call, createUser } from "./helpers";

const signIn = (email: string, password: string) => call("POST", "/auth/login", { body: { email, password } });
const fail = async (times: number, email = "noa@example.com") => {
  for (let i = 0; i < times; i++) expect((await signIn(email, "wrong")).status).toBe(401);
};

beforeEach(async () => {
  await createUser({ email: "noa@example.com", passwordHash: await hash("secret", 4) });
  await createUser({ email: "maya@example.com", passwordHash: await hash("secret", 4) });
});

describe("password guessing", () => {
  it("blocks the account after ten failures, even with the right password, then reopens it", async () => {
    await fail(10);
    const { status, body } = await signIn("noa@example.com", "secret");
    expect(status).toBe(429);
    expect(body.error.code).toBe("TOO_MANY_ATTEMPTS");
    expect((await signIn("maya@example.com", "secret")).status).toBe(200);

    vi.setSystemTime(new Date(Date.now() + 15 * 60 * 1000));
    expect((await signIn("noa@example.com", "secret")).status).toBe(200);
  });

  it("starts counting again after a successful sign-in", async () => {
    await fail(9);
    expect((await signIn("noa@example.com", "secret")).status).toBe(200);
    await fail(9);
    expect((await signIn("noa@example.com", "secret")).status).toBe(200);
  });

  it("counts simultaneous attempts", async () => {
    const attempts = await Promise.all(Array.from({ length: 25 }, () => signIn("noa@example.com", "wrong")));
    expect(attempts.filter(({ status }) => status === 401)).toHaveLength(10);
    expect(attempts.filter(({ status }) => status === 429)).toHaveLength(15);
  });

  it("does not reveal which emails exist", async () => {
    await fail(10, "nobody@example.com");
    expect((await signIn("nobody@example.com", "wrong")).status).toBe(429);
  });
});
