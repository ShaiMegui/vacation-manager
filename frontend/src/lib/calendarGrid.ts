import type { CalendarVacation, IsoDate } from "@/api/types";
import { addDays, weekdayOf } from "./dates";

/** The part of a vacation that falls in one week, drawn as a bar. Columns and lanes start at 1. */
export interface Bar {
  vacation: CalendarVacation;
  column: number;
  span: number;
  /** Vacations that overlap are stacked on different lanes. */
  lane: number;
  startsEarlier: boolean;
  endsLater: boolean;
}

/** The week, Sunday to Saturday, that contains a day. */
export function weekOf(day: IsoDate): IsoDate[] {
  const sunday = addDays(day, -weekdayOf(day));
  return Array.from({ length: 7 }, (_, index) => addDays(sunday, index));
}

/** The full weeks that cover a month written "YYYY-MM". */
export function weeksOf(month: string): IsoDate[][] {
  const weeks: IsoDate[][] = [];
  let week = weekOf(`${month}-01`);
  while (week[0]!.slice(0, 7) <= month) {
    weeks.push(week);
    week = weekOf(addDays(week[0]!, 7));
  }
  return weeks;
}

/** Places the vacations of a week, which must come sorted by start date, as the API sends them. */
export function placeBars(week: IsoDate[], vacations: CalendarVacation[]): Bar[] {
  const [sunday, saturday] = [week[0]!, week[6]!];
  /** For each lane, the last day already taken. */
  const laneEnds: IsoDate[] = [];

  return vacations
    .filter(({ startDate, endDate }) => startDate <= saturday && endDate >= sunday)
    .map((vacation) => {
      const startsEarlier = vacation.startDate < sunday;
      const endsLater = vacation.endDate > saturday;
      const start = startsEarlier ? sunday : vacation.startDate;
      const end = endsLater ? saturday : vacation.endDate;

      const freeLane = laneEnds.findIndex((lastDay) => lastDay < start);
      const lane = freeLane === -1 ? laneEnds.length : freeLane;
      laneEnds[lane] = end;

      const column = week.indexOf(start) + 1;
      return { vacation, column, span: week.indexOf(end) + 2 - column, lane: lane + 1, startsEarlier, endsLater };
    });
}
