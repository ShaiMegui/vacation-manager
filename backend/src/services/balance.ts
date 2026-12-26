import { In } from "typeorm";
import { dataSource } from "../db/dataSource";
import { User } from "../entities/User";
import { RequestStatus, VacationRequest } from "../entities/VacationRequest";
import { assertRange, earlierOf, IsoDate, laterOf, today } from "../lib/dates";
import { ACTIVE_STATUSES } from "./vacationRequests";
import { countWorkingDays, loadHolidayDates } from "./workingDays";

interface DateRange {
  startDate: IsoDate;
  endDate: IsoDate;
}

/**
 * The allowance covers a calendar year, without carry-over. A vacation across New Year counts in
 * each year for the days that fall in it.
 *
 * Without a `year`, answers for the current one. With a `planned` range, answers for the year it
 * starts in, and also tells whether requesting it would exceed the allowance. `editedRequestId`
 * leaves out the request being edited, whose days would otherwise count twice.
 */
export async function getBalance(
  userId: string,
  { year: askedYear, planned, editedRequestId }: { year?: number; planned?: DateRange; editedRequestId?: string },
) {
  if (planned) assertRange(planned.startDate, planned.endDate);

  const { annualAllowance } = await dataSource.manager.findOneByOrFail(User, { id: userId });
  const requests = await dataSource.manager.findBy(VacationRequest, { userId, status: In(ACTIVE_STATUSES) });
  const holidays = await loadHolidayDates();

  const daysInYear = ({ startDate, endDate }: DateRange, year: string): number =>
    countWorkingDays(laterOf(startDate, `${year}-01-01`), earlierOf(endDate, `${year}-12-31`), holidays);

  const totalInYear = (status: RequestStatus, year: string): number =>
    requests
      .filter((request) => request.status === status && request.id !== editedRequestId)
      .reduce((total, request) => total + daysInYear(request, year), 0);

  const yearOf = (date: IsoDate): string => date.slice(0, 4);
  const year = planned ? yearOf(planned.startDate) : (askedYear?.toString() ?? yearOf(today()));
  const used = totalInYear(RequestStatus.Approved, year);
  const balance = {
    year: Number(year),
    annualAllowance,
    used,
    pending: totalInYear(RequestStatus.Pending, year),
    remaining: annualAllowance - used,
  };
  if (!planned) return balance;

  const years = new Set([year, yearOf(planned.endDate)]);
  return {
    ...balance,
    requestedDays: countWorkingDays(planned.startDate, planned.endDate, holidays),
    exceedsAllowance: [...years].some(
      (y) =>
        totalInYear(RequestStatus.Approved, y) +
          totalInYear(RequestStatus.Pending, y) +
          daysInYear(planned, y) >
        annualAllowance,
    ),
  };
}
