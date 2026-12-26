import { In, LessThanOrEqual, MoreThanOrEqual, Not } from "typeorm";
import { config } from "../config";
import { dataSource } from "../db/dataSource";
import { fullName, Role } from "../entities/User";
import { VacationRequest } from "../entities/VacationRequest";
import { assertRange, earlierOf, IsoDate, laterOf, today } from "../lib/dates";
import { Session } from "../lib/session";
import { ACTIVE_STATUSES } from "./vacationRequests";
import { countWorkingDays, listHolidays, loadHolidayDates } from "./workingDays";

/** Pending and approved vacations that touch the range, even if they start before or end after it. */
function findVacations(from: IsoDate, to: IsoDate, excludedUserId?: string): Promise<VacationRequest[]> {
  assertRange(from, to);
  return dataSource.manager.find(VacationRequest, {
    where: {
      status: In(ACTIVE_STATUSES),
      startDate: LessThanOrEqual(to),
      endDate: MoreThanOrEqual(from),
      ...(excludedUserId && { userId: Not(excludedUserId) }),
    },
    relations: { user: true },
    order: { startDate: "ASC", id: "ASC" },
  });
}

/**
 * The whole team sees this, so it carries neither the reason nor the decision comment. The ids are
 * only for those who can open the request: its owner and the validators.
 */
export async function getCalendar(viewer: Session, from: IsoDate, to: IsoDate) {
  const vacations = await findVacations(from, to);
  const holidays = await listHolidays();
  const holidayDates = new Set(holidays.map((holiday) => holiday.date));
  return {
    today: today(),
    weekendDays: config.weekendDays,
    holidays: holidays
      .filter(({ date }) => date >= from && date <= to)
      .map(({ date, label }) => ({ date, label })),
    vacations: vacations.map(({ id, userId, user, startDate, endDate, status }) => ({
      ...(viewer.role === Role.Validator || viewer.userId === userId
        ? { id, userId }
        : { id: null, userId: null }),
      employeeName: fullName(user),
      startDate,
      endDate,
      workingDays: countWorkingDays(startDate, endDate, holidayDates),
      status,
    })),
  };
}

/** Who is already away in the window, and for how many working days of it. */
export async function getCoverage(from: IsoDate, to: IsoDate, excludedUserId?: string) {
  const holidays = await loadHolidayDates();
  const sharedWorkingDays = ({ startDate, endDate }: VacationRequest): number =>
    countWorkingDays(laterOf(startDate, from), earlierOf(endDate, to), holidays);
  // Sharing only a weekend or a public holiday leaves nobody missing at work.
  const vacations = (await findVacations(from, to, excludedUserId)).filter(sharedWorkingDays);
  return {
    peopleAway: new Set(vacations.map((vacation) => vacation.userId)).size,
    vacations: vacations.map((vacation) => ({
      id: vacation.id,
      employeeName: fullName(vacation.user),
      startDate: vacation.startDate,
      endDate: vacation.endDate,
      status: vacation.status,
      sharedWorkingDays: sharedWorkingDays(vacation),
    })),
  };
}
