import { compare } from "bcryptjs";
import { LessThanOrEqual } from "typeorm";
import { dataSource } from "../db/dataSource";
import { SignInAttempts } from "../entities/SignInAttempts";
import { fullName, User } from "../entities/User";
import { HttpError } from "../lib/errors";

// Compared against when the email is unknown, so both failures take the same time.
const UNKNOWN_USER_HASH = "$2b$10$e1l14PduGF/nH9qUWXaBne7ZsvTfwWavCmcFcFqC42IP28TWRwAf2";

export const toUserDto = ({ id, email, firstName, lastName, role }: User) => ({
  id,
  email,
  firstName,
  lastName,
  role,
});

const MAX_ATTEMPTS = 10;
const ATTEMPTS_WINDOW = 15 * 60 * 1000;

/**
 * Counted before the password is checked, so simultaneous attempts cannot slip past the limit.
 *
 * shortcut: the limit is per email, because CEF's local server does not pass the caller's address.
 * Add one per address, at the gateway, before opening the API to the internet.
 */
async function countAttempt(email: string): Promise<void> {
  const now = new Date();
  await dataSource.manager.delete(SignInAttempts, { expiresAt: LessThanOrEqual(now) });
  const [{ count }] = await dataSource.query<[{ count: number }]>(
    `INSERT INTO sign_in_attempts (email, count, "expiresAt") VALUES ($1, 1, $2)
     ON CONFLICT (email) DO UPDATE SET count = sign_in_attempts.count + 1
     RETURNING count`,
    [email, new Date(now.getTime() + ATTEMPTS_WINDOW)],
  );
  if (count > MAX_ATTEMPTS) {
    throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Try again in 15 minutes.");
  }
}

export async function signIn(email: string, password: string) {
  await countAttempt(email);
  const user = await dataSource.manager
    .createQueryBuilder(User, "user")
    .addSelect("user.passwordHash")
    .where("user.email = :email", { email })
    .getOne();
  const isValid = await compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
  if (!user || !isValid) throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong email or password.");
  await dataSource.manager.delete(SignInAttempts, { email });
  return user;
}

export async function getUser(id: string) {
  const user = await dataSource.manager.findOneBy(User, { id });
  if (!user) throw new HttpError(401, "NOT_AUTHENTICATED", "Please sign in.");
  return toUserDto(user);
}

export async function listUsers() {
  const users = await dataSource.manager.find(User, { order: { firstName: "ASC", lastName: "ASC" } });
  return users.map((user) => ({ id: user.id, name: fullName(user) }));
}
