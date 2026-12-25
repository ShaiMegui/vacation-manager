import { compare } from "bcryptjs";
import { dataSource } from "../db/dataSource";
import { fullName, User } from "../entities/User";
import { HttpError } from "../lib/errors";

// Compared against when the email is unknown, so both failures take the same time.
const UNKNOWN_USER_HASH = "$2b$10$e1l14PduGF/nH9qUWXaBne7ZsvTfwWavCmcFcFqC42IP28TWRwAf2";

const toUserDto = ({ id, email, firstName, lastName, role }: User) => ({
  id,
  email,
  firstName,
  lastName,
  role,
});

export async function signIn(email: string, password: string) {
  const user = await dataSource.manager
    .createQueryBuilder(User, "user")
    .addSelect("user.passwordHash")
    .where("user.email = :email", { email })
    .getOne();
  const isValid = await compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
  if (!user || !isValid) throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong email or password.");
  return toUserDto(user);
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
