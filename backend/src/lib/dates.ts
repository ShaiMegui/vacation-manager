import { config } from "../config";
import { HttpError } from "./errors";

/**
 * Vacation dates travel as "YYYY-MM-DD" strings from the database to the screen. They have no time
 * and no time zone, so they cannot shift by a day, and they sort and compare correctly as text.
 */
export type IsoDate = string;

/** The current day in the configured time zone. The Swedish locale formats dates as YYYY-MM-DD. */
export function today(): IsoDate {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: config.timezone }).format(new Date());
}

const toUtc = (date: IsoDate): Date => new Date(`${date}T00:00:00Z`);

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Calendar days between two dates, both included. */
export const countDays = (from: IsoDate, to: IsoDate): number =>
  (toUtc(to).getTime() - toUtc(from).getTime()) / (24 * 60 * 60 * 1000) + 1;

/** 0 is Sunday, 6 is Saturday. */
export const weekday = (date: IsoDate): number => toUtc(date).getUTCDay();

const MAX_RANGE_DAYS = 366;

/** Counting working days walks the range day by day, so a client must not send a thousand years. */
export function assertRange(from: IsoDate, to: IsoDate): void {
  if (to < from || to > addDays(from, MAX_RANGE_DAYS)) {
    throw new HttpError(400, "INVALID_RANGE", "The date range must run forward and last one year at most.");
  }
}

export const laterOf = (a: IsoDate, b: IsoDate): IsoDate => (a > b ? a : b);
export const earlierOf = (a: IsoDate, b: IsoDate): IsoDate => (a < b ? a : b);
