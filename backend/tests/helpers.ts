import { handler } from "../src";
import { dataSource } from "../src/db/dataSource";
import { Role, User } from "../src/entities/User";
import { createSessionCookie } from "../src/lib/session";

interface CallOptions {
  as?: User;
  body?: unknown;
  query?: Record<string, string>;
  headers?: Record<string, string>;
}

/** Calls the real CEF entry point: routing, session, input parser, handler and error mapping. */
export async function call(
  method: string,
  path: string,
  { as, body, query = {}, headers }: CallOptions = {},
) {
  const cookie = as && createSessionCookie(as).split(";")[0];
  const response = await handler({
    method,
    path,
    body: body === undefined ? "" : JSON.stringify(body),
    queryStringParameters: query,
    pathParameters: undefined,
    headers: { "content-type": "application/json", ...(cookie && { cookie }), ...headers },
    version: "commonEvent",
  });
  return {
    status: response.statusCode,
    headers: response.headers ?? {},
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: JSON.parse(response.body ?? "null") as any,
  };
}

let userCount = 0;

export function createUser(values: Partial<User> = {}): Promise<User> {
  userCount += 1;
  return dataSource.manager.save(
    dataSource.manager.create(User, {
      email: `user${userCount}@example.com`,
      passwordHash: "not-a-real-hash",
      firstName: "Test",
      lastName: `User${userCount}`,
      role: Role.Requester,
      annualAllowance: 25,
      ...values,
    }),
  );
}

export const createValidator = (values: Partial<User> = {}) =>
  createUser({ role: Role.Validator, ...values });

/** Submits a request through the API and returns it. */
export async function submit(user: User, startDate: string, endDate: string, reason?: string) {
  const { status, body } = await call("POST", "/vacation-requests", {
    as: user,
    body: { startDate, endDate, reason },
  });
  if (status !== 201) throw new Error(`Could not submit the request: ${JSON.stringify(body)}`);
  return body;
}

/** Opens the request, then decides on what was seen, as the interface does. */
async function decide(decision: "approve" | "reject", as: User, id: string, comment?: string) {
  const { updatedAt } = (await call("GET", `/vacation-requests/${id}`, { as })).body;
  return call("POST", `/vacation-requests/${id}/${decision}`, { as, body: { updatedAt, comment } });
}

export const approve = (validator: User, id: string) => decide("approve", validator, id);

export const reject = (validator: User, id: string, comment?: string) =>
  decide("reject", validator, id, comment);
