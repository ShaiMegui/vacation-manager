import { hash } from "bcryptjs";
import { config } from "../config";
import { Holiday } from "../entities/Holiday";
import { Notification, NotificationType } from "../entities/Notification";
import { RequestStatusHistory } from "../entities/RequestStatusHistory";
import { Role, User } from "../entities/User";
import { RequestStatus, VacationRequest } from "../entities/VacationRequest";
import { addDays, today } from "../lib/dates";
import { connectDatabase } from "./dataSource";

const DEMO_PASSWORD = "Vacation2026!";

const USERS = {
  noa: { firstName: "Noa", lastName: "Levi", role: Role.Requester, annualAllowance: 25 },
  daniel: { firstName: "Daniel", lastName: "Cohen", role: Role.Requester, annualAllowance: 25 },
  maya: { firstName: "Maya", lastName: "Friedman", role: Role.Requester, annualAllowance: 22 },
  // Small allowance: the quickest account to see the "exceeds your balance" warning.
  yossi: { firstName: "Yossi", lastName: "Mizrahi", role: Role.Requester, annualAllowance: 8 },
  // No request on purpose: shows the empty states.
  eitan: { firstName: "Eitan", lastName: "Bar", role: Role.Requester, annualAllowance: 25 },
  tamar: { firstName: "Tamar", lastName: "Shapiro", role: Role.Validator, annualAllowance: 25 },
  david: { firstName: "David", lastName: "Amsalem", role: Role.Validator, annualAllowance: 25 },
};
type UserKey = keyof typeof USERS;

interface SeedRequest {
  user: UserKey;
  /** First and last day, counted from today, so the demo always looks current. */
  days: [from: number, to: number];
  status: RequestStatus;
  reason?: string;
  decidedBy?: UserKey;
  comment?: string;
}

const { Pending, Approved, Rejected, Cancelled } = RequestStatus;

const REQUESTS: SeedRequest[] = [
  { user: "noa", days: [-18, -15], status: Approved, reason: "Family visit", decidedBy: "tamar" },
  { user: "noa", days: [10, 14], status: Pending, reason: "Winter break in Eilat" },
  { user: "daniel", days: [-6, -3], status: Approved, reason: "Moving house", decidedBy: "david" },
  {
    user: "daniel",
    days: [5, 9],
    status: Approved,
    reason: "Ski trip",
    decidedBy: "tamar",
    comment: "Enjoy the snow!",
  },
  {
    user: "daniel",
    days: [18, 21],
    status: Rejected,
    reason: "Long weekend",
    decidedBy: "tamar",
    comment: "Maya and Tamar are already away that week. Could you move it to the following one?",
  },
  { user: "daniel", days: [30, 34], status: Pending, reason: "Wedding abroad" },
  {
    user: "maya",
    days: [-12, -9],
    status: Rejected,
    reason: "City break",
    decidedBy: "david",
    comment: "This is release week, please pick other dates.",
  },
  { user: "maya", days: [3, 6], status: Approved, reason: "Visiting my parents", decidedBy: "tamar" },
  { user: "maya", days: [17, 21], status: Pending },
  { user: "yossi", days: [-20, -17], status: Cancelled, reason: "Hiking trip" },
  { user: "yossi", days: [1, 4], status: Pending, reason: "Home renovation" },
  { user: "yossi", days: [12, 16], status: Approved, reason: "Trip to Rome", decidedBy: "david" },
  { user: "tamar", days: [6, 8], status: Approved, reason: "Rest", decidedBy: "david" },
  { user: "tamar", days: [20, 24], status: Pending, reason: "Family holiday" },
  { user: "david", days: [-2, 2], status: Approved, reason: "Time with the kids", decidedBy: "tamar" },
];

/** Israeli public holidays of 2027. The table is data: replace the rows for another country. */
const HOLIDAYS = [
  { date: "2027-04-22", label: "Passover" },
  { date: "2027-04-28", label: "Seventh day of Passover" },
  { date: "2027-05-12", label: "Independence Day" },
  { date: "2027-06-11", label: "Shavuot" },
  { date: "2027-10-02", label: "Rosh Hashanah" },
  { date: "2027-10-03", label: "Rosh Hashanah, second day" },
  { date: "2027-10-11", label: "Yom Kippur" },
  { date: "2027-10-16", label: "Sukkot" },
  { date: "2027-10-23", label: "Simchat Torah" },
];

const HOUR = 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(Date.now() - days * 24 * HOUR);

async function seed(): Promise<void> {
  if (!config.isDevelopment || !config.isLocalDatabase) {
    throw new Error("The seed erases every table: it only runs with NODE_ENV=development, on a local database.");
  }

  const db = await connectDatabase();
  const passwordHash = await hash(DEMO_PASSWORD, 10);

  await db.transaction(async (manager) => {
    await manager.query(
      "TRUNCATE users, vacation_requests, request_status_history, notifications, holidays, sign_in_attempts CASCADE",
    );
    await manager.insert(Holiday, HOLIDAYS);

    const userIds = {} as Record<UserKey, string>;
    for (const [key, user] of Object.entries(USERS)) {
      const saved = await manager.save(
        manager.create(User, { ...user, email: `${key}@example.com`, passwordHash }),
      );
      userIds[key as UserKey] = saved.id;
    }

    for (const [index, item] of REQUESTS.entries()) {
      const [from, to] = item.days;
      // Submitted at least ten days before a past vacation, and a few days ago for a future one.
      const submittedAt = daysAgo(Math.max(10 - from, 2 + (index % 6)));
      const decidedAt = new Date(submittedAt.getTime() + 20 * HOUR);
      const isDecided = item.decidedBy !== undefined;

      const request = await manager.save(
        manager.create(VacationRequest, {
          userId: userIds[item.user],
          startDate: addDays(today(), from),
          endDate: addDays(today(), to),
          reason: item.reason ?? null,
          status: item.status,
          decisionComment: item.comment ?? null,
          decidedById: item.decidedBy ? userIds[item.decidedBy] : null,
          decidedAt: isDecided ? decidedAt : null,
          createdAt: submittedAt,
        }),
      );

      await manager.insert(RequestStatusHistory, {
        requestId: request.id,
        fromStatus: null,
        toStatus: Pending,
        actorId: userIds[item.user],
        createdAt: submittedAt,
      });
      if (item.status !== Pending) {
        await manager.insert(RequestStatusHistory, {
          requestId: request.id,
          fromStatus: Pending,
          toStatus: item.status,
          actorId: userIds[item.decidedBy ?? item.user],
          comment: item.comment ?? null,
          createdAt: decidedAt,
        });
      }
      if (isDecided) {
        await manager.insert(Notification, {
          userId: userIds[item.user],
          requestId: request.id,
          type:
            item.status === Approved ? NotificationType.RequestApproved : NotificationType.RequestRejected,
          // Vacations already started were read long ago; the others show the unread badge.
          readAt: from <= 0 ? new Date(decidedAt.getTime() + HOUR) : null,
          createdAt: decidedAt,
        });
      }
    }
  });

  console.log(
    `Seeded ${Object.keys(USERS).length} users, ${REQUESTS.length} requests and ${HOLIDAYS.length} holidays.`,
  );
  console.log(`Sign in with noa@example.com or tamar@example.com, password ${DEMO_PASSWORD}`);
  await db.destroy();
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
