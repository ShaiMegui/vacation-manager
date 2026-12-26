import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { sign, verify } from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config";
import { dataSource } from "../db/dataSource";
import { Role, User } from "../entities/User";
import { HttpError } from "./errors";
import { getHeader } from "./request";

const COOKIE_NAME = "session";
const EIGHT_HOURS = 8 * 60 * 60;

export interface Session {
  userId: string;
  role: Role;
}

const claims = z.object({ userId: z.uuid(), sessionVersion: z.int() });

// HttpOnly keeps the token out of reach of any script, so an injected one cannot steal it.
const cookie = (value: string, maxAge: number): string =>
  `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${config.isDevelopment ? "" : "; Secure"}`;

export const createSessionCookie = ({ id, sessionVersion }: Pick<User, "id" | "sessionVersion">): string =>
  cookie(
    sign({ userId: id, sessionVersion }, config.jwtSecret, { algorithm: "HS256", expiresIn: EIGHT_HOURS }),
    EIGHT_HOURS,
  );

export const clearSessionCookie = (): string => cookie("", 0);

// CEF's dev server parses cookies but does not pass them on in event.cookies, so read the header.
const readToken = (event: CommonEvent): string | undefined =>
  getHeader(event, "cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`))?.[1];

/** What the token says, or undefined when it is missing, expired or not ours. */
function readClaims(event: CommonEvent): z.output<typeof claims> | undefined {
  try {
    return claims.parse(verify(readToken(event) ?? "", config.jwtSecret, { algorithms: ["HS256"] }));
  } catch {
    return undefined;
  }
}

/**
 * For input parsers: the signed-in user, or a 401. The user is read again on every request, so a
 * removed right, a deleted account or a sign-out takes effect at once.
 */
export async function requireSession(event: CommonEvent): Promise<Session> {
  if (!readToken(event)) throw new HttpError(401, "NOT_AUTHENTICATED", "Please sign in.");
  const token = readClaims(event);
  const user = token && (await dataSource.manager.findOneBy(User, { id: token.userId }));
  if (!user || user.sessionVersion !== token.sessionVersion) {
    throw new HttpError(401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  }
  return { userId: user.id, role: user.role };
}

/** For input parsers: the signed-in validator, or a 401 or 403. */
export async function requireValidator(event: CommonEvent): Promise<Session> {
  const session = await requireSession(event);
  if (session.role !== Role.Validator) {
    throw new HttpError(403, "VALIDATOR_ONLY", "Only validators can do this.");
  }
  return session;
}

/** Ends every session of the user. Does nothing for a cookie that is no longer valid. */
export async function endSessions(event: CommonEvent): Promise<void> {
  const token = readClaims(event);
  if (!token) return;
  const { userId: id, sessionVersion } = token;
  await dataSource.manager.increment(User, { id, sessionVersion }, "sessionVersion", 1);
}
