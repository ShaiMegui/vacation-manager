import { hash } from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { dataSource } from "../src/db/dataSource";
import { Role, User } from "../src/entities/User";
import { call, createUser } from "./helpers";

const email = "tamar@example.com";
let tamar: User;

beforeEach(async () => {
  tamar = await createUser({ email, role: Role.Validator, passwordHash: await hash("secret", 4) });
});

async function signIn(): Promise<string> {
  const { headers } = await call("POST", "/auth/login", { body: { email, password: "secret" } });
  return String(headers["Set-Cookie"]).split(";")[0];
}
const get = (path: string, cookie: string) => call("GET", path, { headers: { cookie } });
const signOut = (cookie: string) => call("POST", "/auth/logout", { headers: { cookie } });

describe("an open session", () => {
  it("loses the validator role as soon as the user does", async () => {
    const cookie = await signIn();
    expect((await get("/users", cookie)).status).toBe(200);
    await dataSource.manager.update(User, tamar.id, { role: Role.Requester });
    expect((await get("/users", cookie)).body.error.code).toBe("VALIDATOR_ONLY");
  });

  it("stops when the user is deleted", async () => {
    const cookie = await signIn();
    await dataSource.manager.delete(User, tamar.id);
    const { status, body } = await get("/vacation-requests/mine", cookie);
    expect(status).toBe(401);
    expect(body.error.code).toBe("SESSION_EXPIRED");
  });

  it("cannot be reused after signing out, even from a copied cookie", async () => {
    const cookie = await signIn();
    expect((await signOut(cookie)).status).toBe(200);
    expect((await get("/me", cookie)).body.error.code).toBe("SESSION_EXPIRED");
    expect((await get("/me", await signIn())).status).toBe(200);
  });

  it("is not closed by an older cookie", async () => {
    const stolen = await signIn();
    await signOut(stolen);
    const current = await signIn();
    await signOut(stolen);
    expect((await get("/me", current)).status).toBe(200);
  });
});
