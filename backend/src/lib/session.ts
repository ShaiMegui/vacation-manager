import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { sign, verify } from "jsonwebtoken";
import { config } from "../config";
import { Role } from "../entities/User";
import { HttpError } from "./errors";
import { getHeader } from "./request";

const COOKIE_NAME = "session";
const EIGHT_HOURS = 8 * 60 * 60;

export interface Session {
  userId: string;
  role: Role;
}

// HttpOnly keeps the token out of reach of any script, so an injected one cannot steal it.
const cookie = (value: string, maxAge: number): string =>
  `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${config.isDevelopment ? "" : "; Secure"}`;

export const createSessionCookie = ({ userId, role }: Session): string =>
  cookie(
    sign({ userId, role }, config.jwtSecret, { algorithm: "HS256", expiresIn: EIGHT_HOURS }),
    EIGHT_HOURS,
  );

export const clearSessionCookie = (): string => cookie("", 0);

/** For input parsers: the signed-in user, or a 401. */
export function requireSession(event: CommonEvent): Session {
  // CEF's dev server parses cookies but does not pass them on in event.cookies, so read the header.
  const token = getHeader(event, "cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`))?.[1];
  if (!token) throw new HttpError(401, "NOT_AUTHENTICATED", "Please sign in.");
  try {
    const { userId, role } = verify(token, config.jwtSecret, { algorithms: ["HS256"] }) as Session;
    return { userId, role };
  } catch {
    throw new HttpError(401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  }
}

/** For input parsers: the signed-in validator, or a 401 or 403. */
export function requireValidator(event: CommonEvent): Session {
  const session = requireSession(event);
  if (session.role !== Role.Validator) {
    throw new HttpError(403, "VALIDATOR_ONLY", "Only validators can do this.");
  }
  return session;
}
