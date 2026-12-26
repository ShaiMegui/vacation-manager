import { In } from "typeorm";
import { config } from "../config";
import { dataSource } from "../db/dataSource";
import { VacationRequest } from "../entities/VacationRequest";
import { addDays, countDays, IsoDate, today, weekday } from "../lib/dates";
import { getBalance } from "./balance";
import { ACTIVE_STATUSES } from "./vacationRequests";
import { listHolidays, listWorkingDays } from "./workingDays";

const DAYS_AHEAD = 365;
/** One working week. */
const MAX_DAYS_TAKEN = 5;
const MAX_SUGGESTIONS = 3;

interface Suggestion {
  /** The vacation to request. */
  startDate: IsoDate;
  endDate: IsoDate;
  workingDays: number;
  /** The whole time off, with the weekends and public holidays around the vacation. */
  offFrom: IsoDate;
  offTo: IsoDate;
  daysOff: number;
  /** Names of the public holidays that make it worth it. */
  holidays: string[];
}

/** Days off that are not taken from the balance. */
const freeDays = ({ daysOff, workingDays }: Suggestion): number => daysOff - workingDays;

/**
 * When a few working days, next to a public holiday, give the longest time off. Tries every group of
 * 1 to 5 working days in a row over the coming year, and keeps the ones with the most free days.
 */
export async function findBestDates(userId: string): Promise<Suggestion[]> {
  const firstDay = today();
  const lastDay = addDays(firstDay, DAYS_AHEAD);
  // A public holiday on a weekend frees nothing.
  const holidays = (await listHolidays()).filter(({ date }) => !config.weekendDays.includes(weekday(date)));
  const workingDays = listWorkingDays(firstDay, lastDay, new Set(holidays.map(({ date }) => date)));

  const ownVacations = await dataSource.manager.findBy(VacationRequest, { userId, status: In(ACTIVE_STATUSES) });
  const daysLeft = new Map<string, number>();
  for (const year of new Set([firstDay.slice(0, 4), lastDay.slice(0, 4)])) {
    const { remaining, pending } = await getBalance(userId, { year: Number(year) });
    daysLeft.set(year, remaining - pending);
  }

  const candidates: Suggestion[] = [];
  for (let first = 0; first < workingDays.length; first += 1) {
    // Up to the day before the last known working day: the time off ends just before the next one.
    for (let taken = 1; taken <= MAX_DAYS_TAKEN && first + taken < workingDays.length; taken += 1) {
      const days = workingDays.slice(first, first + taken);
      const offFrom = first === 0 ? firstDay : addDays(workingDays[first - 1], 1);
      const offTo = addDays(workingDays[first + taken], -1);
      const names = holidays.filter(({ date }) => offFrom <= date && date <= offTo).map(({ label }) => label);

      const isAffordable = [...daysLeft].every(
        ([year, left]) => days.filter((day) => day.startsWith(year)).length <= left,
      );
      const isFree = !ownVacations.some(({ startDate, endDate }) => startDate <= offTo && offFrom <= endDate);
      if (names.length === 0 || !isAffordable || !isFree) continue;

      candidates.push({
        startDate: days[0],
        endDate: days[days.length - 1],
        workingDays: taken,
        offFrom,
        offTo,
        daysOff: countDays(offFrom, offTo),
        holidays: names,
      });
    }
  }

  // The most free days first, then the cheapest, then the soonest.
  candidates.sort(
    (a, b) =>
      freeDays(b) - freeDays(a) || a.workingDays - b.workingDays || a.startDate.localeCompare(b.startDate),
  );
  const best: Suggestion[] = [];
  for (const candidate of candidates) {
    const isNew = best.every(({ offFrom, offTo }) => candidate.offTo < offFrom || offTo < candidate.offFrom);
    if (isNew && best.length < MAX_SUGGESTIONS) best.push(candidate);
  }
  return best;
}
