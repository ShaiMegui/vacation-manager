import { Response } from "commoneventframework";
import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateBody } from "../lib/request";
import { clearSessionCookie, createSessionCookie } from "../lib/session";
import { signIn } from "../services/users";

const credentials = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email").max(254),
  // bcrypt ignores everything after 72 bytes.
  password: z.string().min(1, "Enter your password").max(72),
});

export const parseLogin = (event: CommonEvent) => validateBody(event, credentials);

export async function login({ email, password }: ReturnType<typeof parseLogin>) {
  const user = await signIn(email, password);
  const cookie = createSessionCookie({ userId: user.id, role: user.role });
  return new Response(200, { user }, { "Set-Cookie": cookie });
}

export async function logout() {
  return new Response(200, {}, { "Set-Cookie": clearSessionCookie() });
}
