function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.`);
  return value;
}

function parseWeekendDays(value: string): number[] {
  const days = value.split(",").map((day) => Number.parseInt(day, 10));
  if (days.some((day) => !(day >= 0 && day <= 6))) {
    throw new Error(`WEEKEND_DAYS must list weekday numbers from 0 (Sunday) to 6, got "${value}"`);
  }
  return days;
}

export const config = {
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  isProduction: process.env.NODE_ENV === "production",
  /** Decides what "today" is, whatever the time zone of the server. */
  timezone: process.env.TIMEZONE ?? "Asia/Jerusalem",
  /** JavaScript weekday numbers: 0 is Sunday, 5 Friday, 6 Saturday. */
  weekendDays: parseWeekendDays(process.env.WEEKEND_DAYS ?? "5,6"),
};
