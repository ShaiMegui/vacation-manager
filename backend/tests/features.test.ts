import { beforeEach, describe, expect, it } from "vitest";
import { dataSource } from "../src/db/dataSource";
import { Holiday } from "../src/entities/Holiday";
import { User } from "../src/entities/User";
import { VacationRequest } from "../src/entities/VacationRequest";
import { countWorkingDays } from "../src/services/workingDays";
import { approve, call, createUser, createValidator, reject, submit } from "./helpers";

let noa: User;
let validator: User;

beforeEach(async () => {
  noa = await createUser({ firstName: "Noa", lastName: "Levi", annualAllowance: 10 });
  validator = await createValidator({ firstName: "Tamar", lastName: "Shapiro" });
  await dataSource.manager.insert(Holiday, { date: "2027-04-22", label: "Passover" });
});

describe("working days", () => {
  const none = new Set<string>();

  it("leaves out the weekend and public holidays", async () => {
    // Sunday to Thursday, with Passover on the Thursday
    expect((await submit(noa, "2027-04-18", "2027-04-22")).workingDays).toBe(4);
    // Friday to the Saturday of the next week
    expect(countWorkingDays("2027-04-09", "2027-04-17", none)).toBe(5);
  });

  it("follows the configured weekend", () => {
    const israel = [5, 6];
    const france = [0, 6];
    // Friday 9 April, then Sunday 11 April
    expect(countWorkingDays("2027-04-09", "2027-04-09", none, israel)).toBe(0);
    expect(countWorkingDays("2027-04-09", "2027-04-09", none, france)).toBe(1);
    expect(countWorkingDays("2027-04-11", "2027-04-11", none, israel)).toBe(1);
    expect(countWorkingDays("2027-04-11", "2027-04-11", none, france)).toBe(0);
  });

  it("does not lose a day when the clocks change", () => {
    // Israel moves to summer time on Friday 26 March 2027, New York on 14 March
    expect(countWorkingDays("2027-03-07", "2027-04-03", none)).toBe(20);
  });
});

describe("balance", () => {
  const balance = (query?: Record<string, string>) => call("GET", "/me/balance", { as: noa, query });

  it("separates used and pending days, and ignores rejected ones", async () => {
    await approve(validator, (await submit(noa, "2027-04-11", "2027-04-13")).id);
    await submit(noa, "2027-05-02", "2027-05-03");
    await reject(validator, (await submit(noa, "2027-06-06", "2027-06-08")).id, "No");
    expect((await balance()).body).toEqual({
      year: 2027,
      annualAllowance: 10,
      used: 3,
      pending: 2,
      remaining: 7,
    });
  });

  it("warns only above the allowance, pending days included", async () => {
    await submit(noa, "2027-04-11", "2027-04-15");
    const fits = await balance({ startDate: "2027-05-02", endDate: "2027-05-06" });
    expect(fits.body).toMatchObject({ requestedDays: 5, exceedsAllowance: false });
    const tooLong = await balance({ startDate: "2027-05-02", endDate: "2027-05-09" });
    expect(tooLong.body).toMatchObject({ requestedDays: 6, exceedsAllowance: true });
  });

  it("does not block a request above the allowance", async () => {
    expect((await submit(noa, "2027-05-02", "2027-05-20")).status).toBe("PENDING");
  });

  it("does not count the edited request twice", async () => {
    const { id } = await submit(noa, "2027-05-02", "2027-05-09");
    const range = { startDate: "2027-05-02", endDate: "2027-05-10" };
    expect((await balance(range)).body.exceedsAllowance).toBe(true);
    expect((await balance({ ...range, editedRequestId: id })).body.exceedsAllowance).toBe(false);
  });

  it("splits a vacation across New Year between both years", async () => {
    // Sunday 26 December 2027 to Thursday 6 January 2028: 5 working days, then 5
    await approve(validator, (await submit(noa, "2027-12-26", "2028-01-06")).id);
    expect((await balance()).body.used).toBe(5);
    const nextYear = await balance({ startDate: "2028-03-05", endDate: "2028-03-05" });
    expect(nextYear.body).toMatchObject({ year: 2028, used: 5 });
  });

  it("answers for another year on demand", async () => {
    await submit(noa, "2028-03-05", "2028-03-06");
    expect((await balance()).body).toMatchObject({ year: 2027, pending: 0 });
    expect((await balance({ year: "2028" })).body).toMatchObject({ year: 2028, pending: 2, remaining: 10 });
    expect((await balance({ year: "soon" })).status).toBe(400);
  });

  it("refuses an incomplete, reversed or endless range", async () => {
    expect((await balance({ startDate: "2027-05-02" })).status).toBe(400);
    expect((await balance({ startDate: "2027-05-02", endDate: "2027-05-01" })).status).toBe(400);
    expect((await balance({ startDate: "2027-05-02", endDate: "9999-01-01" })).status).toBe(400);
  });
});

describe("best dates", () => {
  const bestDates = async () => (await call("GET", "/me/best-dates", { as: noa })).body.items;
  const addHoliday = (date: string, label: string) => dataSource.manager.insert(Holiday, { date, label });
  /** From Passover, Thursday 22 April, to Saturday 1 May */
  const passoverBridge = {
    startDate: "2027-04-25",
    endDate: "2027-04-29",
    workingDays: 4,
    offFrom: "2027-04-22",
    offTo: "2027-05-01",
    daysOff: 10,
    holidays: ["Passover", "Seventh day of Passover"],
  };

  beforeEach(() => addHoliday("2027-04-28", "Seventh day of Passover"));

  it("joins public holidays and weekends for the fewest days taken", async () => {
    expect(await bestDates()).toEqual([passoverBridge]);
  });

  it("puts the most free days first, and never the same days twice", async () => {
    await addHoliday("2027-05-12", "Independence Day");
    const items = await bestDates();
    expect(items).toMatchObject([passoverBridge, { startDate: "2027-05-09", endDate: "2027-05-13", daysOff: 9 }]);
  });

  it("ignores a holiday that falls on a weekend", async () => {
    await dataSource.manager.clear(Holiday);
    await addHoliday("2027-06-11", "Shavuot");
    expect(await bestDates()).toEqual([]);
  });

  it("avoids my other vacations, but not the cancelled ones", async () => {
    const { id } = await submit(noa, "2027-04-26", "2027-04-27");
    expect(await bestDates()).toMatchObject([
      { startDate: "2027-04-18", endDate: "2027-04-21", daysOff: 9 },
      { startDate: "2027-04-29", endDate: "2027-04-29", daysOff: 4 },
    ]);
    await call("POST", `/vacation-requests/${id}/cancel`, { as: noa, body: {} });
    expect(await bestDates()).toEqual([passoverBridge]);
  });

  it("stays within the balance, pending days included", async () => {
    // 7 of the 10 days are asked for: 3 are left
    await submit(noa, "2027-07-04", "2027-07-12");
    expect(await bestDates()).toMatchObject([{ startDate: "2027-04-25", endDate: "2027-04-27", workingDays: 3 }]);
  });

  it("uses the balance of the year the days fall in", async () => {
    await submit(noa, "2027-07-04", "2027-07-15");
    await addHoliday("2028-03-14", "Purim");
    expect(await bestDates()).toMatchObject([{ startDate: "2028-03-12", holidays: ["Purim"] }]);
  });

  it("does not start in the past", async () => {
    await dataSource.manager.clear(Holiday);
    // Today is Sunday 4 April: the weekend before is over
    await addHoliday("2027-04-04", "Holiday");
    expect((await bestDates())[0]).toMatchObject({ offFrom: "2027-04-04", offTo: "2027-04-10", daysOff: 7 });
  });

  it("needs a session", async () => {
    expect((await call("GET", "/me/best-dates")).status).toBe(401);
  });
});

describe("calendar", () => {
  const calendar = (user: User, from: string, to: string) =>
    call("GET", "/calendar", { as: user, query: { from, to } });

  it("returns pending and approved vacations that touch the range, never the others", async () => {
    const pending = await submit(noa, "2027-04-28", "2027-05-03");
    const daniel = await createUser();
    const approved = await submit(daniel, "2027-05-30", "2027-06-02");
    await approve(validator, approved.id);
    const rejected = await submit(daniel, "2027-05-10", "2027-05-11");
    await reject(validator, rejected.id, "No");
    const cancelled = await submit(daniel, "2027-05-12", "2027-05-13");
    await call("POST", `/vacation-requests/${cancelled.id}/cancel`, { as: daniel, body: {} });
    await submit(daniel, "2027-06-06", "2027-06-07");

    const { body } = await calendar(validator, "2027-05-01", "2027-05-31");
    expect(body.vacations.map((vacation: { id: string }) => vacation.id)).toEqual([pending.id, approved.id]);
  });

  it("shows the team the four agreed fields and no private one", async () => {
    await submit(noa, "2027-04-18", "2027-04-22", "Medical appointment");
    const { body } = await calendar(await createUser(), "2027-04-01", "2027-04-30");
    expect(body).toMatchObject({
      today: "2027-04-04",
      weekendDays: [5, 6],
      holidays: [{ date: "2027-04-22", label: "Passover" }],
    });
    expect(body.vacations).toEqual([
      {
        id: null,
        userId: null,
        employeeName: "Noa Levi",
        startDate: "2027-04-18",
        endDate: "2027-04-22",
        workingDays: 4,
        status: "PENDING",
      },
    ]);
  });

  it("gives the ids of a vacation to its owner and to validators, who can open it", async () => {
    const { id } = await submit(noa, "2027-04-18", "2027-04-22");
    for (const viewer of [noa, validator]) {
      const { body } = await calendar(viewer, "2027-04-01", "2027-04-30");
      expect(body.vacations).toMatchObject([{ id, userId: noa.id }]);
    }
  });

  it("needs a valid range", async () => {
    expect((await calendar(noa, "2027-05-01", "2027-04-01")).status).toBe(400);
    expect((await call("GET", "/calendar", { as: noa })).status).toBe(400);
  });
});

describe("team coverage", () => {
  it("lists who else is away, with the working days in common", async () => {
    const request = await submit(noa, "2027-04-18", "2027-04-22");
    const daniel = await createUser({ firstName: "Daniel", lastName: "Cohen" });
    await submit(daniel, "2027-04-20", "2027-04-29");

    const { body } = await call("GET", "/calendar/coverage", {
      as: validator,
      query: { from: request.startDate, to: request.endDate, excludeUserId: noa.id },
    });
    expect(body.peopleAway).toBe(1);
    // Tuesday and Wednesday: the Thursday is Passover
    expect(body.vacations).toMatchObject([
      { employeeName: "Daniel Cohen", sharedWorkingDays: 2, status: "PENDING" },
    ]);
  });

  it("leaves out someone who only shares days off", async () => {
    const daniel = await createUser({ firstName: "Daniel", lastName: "Cohen" });
    // Passover, then the weekend, then Sunday the 25th
    await submit(daniel, "2027-04-22", "2027-04-25");
    const { body } = await call("GET", "/calendar/coverage", {
      as: validator,
      query: { from: "2027-04-18", to: "2027-04-24" },
    });
    expect(body).toEqual({ peopleAway: 0, vacations: [] });
  });
});

describe("status history", () => {
  it("records every transition with its author and comment", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    await reject(validator, id, "Release week");
    const { body } = await call("GET", `/vacation-requests/${id}/history`, { as: noa });
    expect(body.items).toMatchObject([
      { fromStatus: null, toStatus: "PENDING", actorName: "Noa Levi", comment: null },
      { fromStatus: "PENDING", toStatus: "REJECTED", actorName: "Tamar Shapiro", comment: "Release week" },
    ]);
  });
});

describe("audit trail", () => {
  it("cannot be erased by deleting a user or a request", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    await approve(validator, id);
    await expect(dataSource.manager.delete(User, noa.id)).rejects.toThrow("foreign key");
    await expect(dataSource.manager.delete(User, validator.id)).rejects.toThrow("foreign key");
    await expect(dataSource.manager.delete(VacationRequest, id)).rejects.toThrow("foreign key");
  });
});

describe("privacy of a request", () => {
  it("opens for its owner and validators only", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12", "Medical appointment");
    const colleague = await createUser();
    for (const path of [`/vacation-requests/${id}`, `/vacation-requests/${id}/history`]) {
      expect((await call("GET", path, { as: noa })).status).toBe(200);
      expect((await call("GET", path, { as: validator })).status).toBe(200);
      // The same answer as for a request that does not exist.
      expect((await call("GET", path, { as: colleague })).body.error.code).toBe("REQUEST_NOT_FOUND");
    }
  });
});

describe("notifications", () => {
  const list = async (user: User) => (await call("GET", "/notifications", { as: user })).body;
  const markRead = (user: User, id: string) =>
    call("POST", `/notifications/${id}/read`, { as: user, body: {} });

  it("tells the requester about each decision, until read", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    expect((await list(noa)).unreadCount).toBe(0);
    await reject(validator, id, "Release week");

    const { unreadCount, items } = await list(noa);
    expect(unreadCount).toBe(1);
    expect(items).toMatchObject([
      {
        type: "REQUEST_REJECTED",
        requestId: id,
        startDate: "2027-04-11",
        comment: "Release week",
        readAt: null,
      },
    ]);
    expect((await markRead(noa, items[0].id)).status).toBe(200);
    expect((await list(noa)).unreadCount).toBe(0);
    expect((await list(validator)).items).toEqual([]);
  });

  it("cannot be read by someone else", async () => {
    await approve(validator, (await submit(noa, "2027-04-11", "2027-04-12")).id);
    const [notification] = (await list(noa)).items;
    expect((await markRead(validator, notification.id)).status).toBe(404);
    expect((await list(noa)).unreadCount).toBe(1);
  });
});

describe("validator list", () => {
  const list = (query?: Record<string, string>) =>
    call("GET", "/vacation-requests", { as: validator, query });

  it("puts pending requests first, filters and paginates", async () => {
    const approved = await submit(noa, "2027-05-02", "2027-05-03");
    await approve(validator, approved.id);
    const early = await submit(noa, "2027-04-11", "2027-04-12");
    const daniel = await createUser();
    const late = await submit(daniel, "2027-06-06", "2027-06-07");

    const all = await list();
    expect(all.body).toMatchObject({ total: 3, page: 1, pageSize: 10 });
    expect(all.body.items.map((item: { id: string }) => item.id)).toEqual([late.id, early.id, approved.id]);

    const secondPage = await list({ page: "2", pageSize: "2" });
    expect(secondPage.body.total).toBe(3);
    expect(secondPage.body.items.map((item: { id: string }) => item.id)).toEqual([approved.id]);

    expect((await list({ status: "APPROVED" })).body.total).toBe(1);
    expect((await list({ userId: daniel.id })).body.total).toBe(1);
    expect((await list({ userId: daniel.id, status: "APPROVED" })).body.total).toBe(0);
  });

  it("refuses an unknown status or page", async () => {
    expect((await list({ status: "MAYBE" })).status).toBe(400);
    expect((await list({ page: "0" })).status).toBe(400);
  });

  it("gives requesters their own requests only", async () => {
    const mine = await submit(noa, "2027-04-11", "2027-04-12");
    await submit(await createUser(), "2027-04-11", "2027-04-12");
    const { body } = await call("GET", "/vacation-requests/mine", { as: noa });
    expect(body.items.map((item: { id: string }) => item.id)).toEqual([mine.id]);
    expect(
      (await call("GET", "/vacation-requests/mine", { as: noa, query: { status: "APPROVED" } })).body.items,
    ).toEqual([]);
  });
});
