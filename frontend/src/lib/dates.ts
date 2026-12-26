import type { IsoDate } from "@/api/types";

// Dates have no time zone. Reading and printing them in UTC keeps the day the API sent, wherever
// the browser is.
const toUtc = (date: IsoDate): Date => new Date(`${date}T00:00:00Z`);

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const monthTitle = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekdayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const moment = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

/** "Monday 4 January 2027" */
export const formatDate = (date: IsoDate): string => longDate.format(toUtc(date));

/** "4–8 Jan 2027", or "4 Jan 2027" for a single day */
export const formatRange = (start: IsoDate, end: IsoDate): string =>
  shortDate.formatRange(toUtc(start), toUtc(end));

/** "January 2027", from any day of that month */
export const formatMonth = (date: IsoDate): string => monthTitle.format(toUtc(date));

/** "4 Jan" */
export const formatDayMonth = (date: IsoDate): string => dayMonth.format(toUtc(date));

/** "Monday" */
export const formatWeekdayLong = (date: IsoDate): string => weekdayLong.format(toUtc(date));

/** "Mon" */
export const formatWeekday = (date: IsoDate): string => weekday.format(toUtc(date));

/** A moment sent by the API, in the reader's own time zone. */
export const formatMoment = (timestamp: string): string => moment.format(new Date(timestamp));

/** Whether a value, typed in the address for example, is a day written "YYYY-MM-DD". */
export const isIsoDate = (value: unknown): value is IsoDate =>
  typeof value === "string" && /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(toUtc(value).getTime());

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** From one day to another: 1 for the next day. */
export const daysBetween = (from: IsoDate, to: IsoDate): number =>
  (toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000;

/** JavaScript weekday number: 0 is Sunday. */
export const weekdayOf = (date: IsoDate): number => toUtc(date).getUTCDay();

export const formatDays = (count: number): string => `${count} working ${count === 1 ? "day" : "days"}`;
