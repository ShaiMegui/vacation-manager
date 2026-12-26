import { Response } from "commoneventframework";

/** An error the client is meant to see. Anything else becomes an opaque 500. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** A broken business rule. */
export const conflict = (code: string, message: string): HttpError => new HttpError(409, code, message);

export function toErrorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return new Response(error.status, { error: { code: error.code, message: error.message } });
  }
  console.error(error);
  return new Response(500, {
    error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." },
  });
}
