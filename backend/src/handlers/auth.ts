import { Response } from "commoneventframework";
import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateBody } from "../lib/request";
import { clearSessionCookie, createSessionCookie, endSessions } from "../lib/session";
import { signIn, toUserDto } from "../services/users";
import { Parsed } from "./types";

const credentials = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email").max(254),
  // bcrypt ignores everything after 72 bytes.
  password: z.string().min(1, "Enter your password").max(72),
});

export const parseLogin = (event: CommonEvent) => validateBody(event, credentials);

export async function login({ email, password }: Parsed<typeof parseLogin>) {
  const user = await signIn(email, password);
  return new Response(200, { user: toUserDto(user) }, { "Set-Cookie": createSessionCookie(user) });
}

export async function logout(_input: unknown, event: CommonEvent) {
  await endSessions(event);
  return new Response(200, {}, { "Set-Cookie": clearSessionCookie() });
}
