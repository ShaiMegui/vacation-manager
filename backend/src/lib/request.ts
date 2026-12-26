import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { HttpError } from "./errors";

/** API Gateway v1 keeps the client's header casing, the other sources send lower case. */
export function getHeader(event: CommonEvent, name: string): string | undefined {
  const entry = Object.entries(event.headers ?? {}).find(([key]) => key.toLowerCase() === name);
  return entry?.[1];
}

const MAX_BODY_LENGTH = 50_000;

/**
 * The JSON check is a CSRF protection, on top of the SameSite cookie: an HTML form on another site
 * cannot send JSON.
 */
export function assertAcceptableWrite(event: CommonEvent): void {
  if (event.method === "GET") return;
  if ((event.body?.length ?? 0) > MAX_BODY_LENGTH) {
    throw new HttpError(413, "BODY_TOO_LARGE", "This request is too large.");
  }
  if (!getHeader(event, "content-type")?.startsWith("application/json")) {
    throw new HttpError(415, "JSON_REQUIRED", "Send this request with the application/json content type.");
  }
}

export function validate<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  const field = issue.path.join(".");
  throw new HttpError(400, "VALIDATION_ERROR", field ? `${field}: ${issue.message}` : issue.message);
}

/** PostgreSQL text cannot hold the null character, and nobody types one. */
function refuseNullCharacter(_key: string, value: unknown): unknown {
  if (typeof value === "string" && value.includes("\0")) throw new Error("Null character");
  return value;
}

export function validateBody<Schema extends z.ZodType>(event: CommonEvent, schema: Schema): z.output<Schema> {
  let body: unknown;
  try {
    body = JSON.parse(event.body || "{}", refuseNullCharacter);
  } catch {
    throw new HttpError(400, "INVALID_JSON", "The request body is not valid JSON, or has a null character.");
  }
  return validate(schema, body);
}

export const validateQuery = <Schema extends z.ZodType>(
  event: CommonEvent,
  schema: Schema,
): z.output<Schema> => validate(schema, event.queryStringParameters ?? {});

export const validateId = (event: CommonEvent): string =>
  validate(z.object({ id: z.uuid() }), event.pathParameters).id;
