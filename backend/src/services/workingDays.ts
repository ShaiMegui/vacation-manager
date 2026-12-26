import { config } from "../config";
import { dataSource } from "../db/dataSource";
import { Holiday } from "../entities/Holiday";
import { addDays, IsoDate, weekday } from "../lib/dates";

export const listHolidays = (): Promise<Holiday[]> =>
  dataSource.manager.find(Holiday, { order: { date: "ASC" } });

/** shortcut: loads the whole table, fine for a few dozen rows; filter by year if it grows. */
export async function loadHolidayDates(): Promise<ReadonlySet<IsoDate>> {
  return new Set((await listHolidays()).map((holiday) => holiday.date));
}

/** Days actually taken off between two dates, both included: no weekend, no public holiday. */
export function listWorkingDays(
  startDate: IsoDate,
  endDate: IsoDate,
  holidays: ReadonlySet<IsoDate>,
  weekendDays: readonly number[] = config.weekendDays,
): IsoDate[] {
  const days: IsoDate[] = [];
  for (let day = startDate; day <= endDate; day = addDays(day, 1)) {
    if (!weekendDays.includes(weekday(day)) && !holidays.has(day)) days.push(day);
  }
  return days;
}

export const countWorkingDays = (...range: Parameters<typeof listWorkingDays>): number =>
  listWorkingDays(...range).length;
