import { afterEach, describe, expect, it } from "vitest";
import { config } from "../src/config";
import { handler } from "../src";
import { call, createUser } from "./helpers";

afterEach(() => {
  config.isDevelopment = false;
});

describe("routes that CEF adds by itself", () => {
  const internal = [
    ["GET", "/context"],
    ["GET", "/dependencies"],
    ["GET", "/info"],
    ["POST", "/parameter-store/flush"],
    ["POST", "/parameter-store/reload"],
  ];

  it.each([...internal, ["GET", "/doc"], ["GET", "/doc/spec"]])("closes %s %s", async (method, path) => {
    const { status, body } = await call(method, path);
    expect(status).toBe(404);
    expect(body.error.code).toBe("ROUTE_NOT_FOUND");
  });

  it.each(internal)("closes %s %s in development too", async (method, path) => {
    config.isDevelopment = true;
    expect((await call(method, path)).status).toBe(404);
  });

  it("serves the documentation in development, with a script that cannot change", async () => {
    config.isDevelopment = true;
    const { body } = await handler({
      method: "GET",
      path: "/doc",
      body: "",
      queryStringParameters: {},
      pathParameters: undefined,
      headers: {},
      version: "commonEvent",
    });
    const scripts = body?.match(/<script[^>]+src=[^>]+>/g);
    expect(scripts).toHaveLength(1);
    expect(scripts?.[0]).toMatch(/api-reference@\d+\.\d+\.\d+\/.+ integrity="sha256-.+" crossorigin="anonymous"/);
  });
});

describe("response headers", () => {
  it.each(["/me", "/nope"])("protects %s and opens it to no other site", async (path) => {
    const { headers } = await call("GET", path, { as: await createUser() });
    expect(headers).toMatchObject({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Strict-Transport-Security": "max-age=31536000",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    });
    expect(Object.keys(headers).filter((name) => name.startsWith("Access-Control-"))).toEqual([]);
  });
});
