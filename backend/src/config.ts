function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

/** Whoever knows this key can sign in as anyone, so a placeholder or a short one is refused. */
function requiredKey(name: string): string {
  const value = required(name);
  if (value.length < 32) {
    throw new Error(`${name} needs at least 32 characters, for example the output of: openssl rand -hex 32`);
  }
  return value;
}

function parseWeekendDays(value: string): number[] {
  const days = value.split(",").map((day) => Number.parseInt(day, 10));
  if (days.some((day) => !(day >= 0 && day <= 6))) {
    throw new Error(`WEEKEND_DAYS must list weekday numbers from 0 (Sunday) to 6, got "${value}"`);
  }
  return days;
}

const databaseUrl = required("DATABASE_URL");

export const config = {
  databaseUrl,
  /** A URL without a host is a local socket. */
  isLocalDatabase: ["", "localhost", "127.0.0.1", "[::1]"].includes(new URL(databaseUrl).hostname),
  jwtSecret: requiredKey("JWT_SECRET"),
  /** Anything else is treated as production, so forgetting NODE_ENV leaves the protections on. */
  isDevelopment: process.env.NODE_ENV === "development",
  /** Decides what "today" is, whatever the time zone of the server. */
  timezone: process.env.TIMEZONE ?? "Asia/Jerusalem",
  /** JavaScript weekday numbers: 0 is Sunday, 5 Friday, 6 Saturday. */
  weekendDays: parseWeekendDays(process.env.WEEKEND_DAYS ?? "5,6"),
};
