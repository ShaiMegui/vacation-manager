import { beforeEach, describe, expect, it, vi } from "vitest";
import { dataSource } from "../src/db/dataSource";
import { User } from "../src/entities/User";
import { RequestStatus, VacationRequest } from "../src/entities/VacationRequest";
import { approve, call, createUser, createValidator, reject, submit } from "./helpers";

// "Today" is Sunday 4 April 2027, see setup.ts.
const TODAY = "2027-04-04";
const YESTERDAY = "2027-04-03";

let noa: User;
let validator: User;

beforeEach(async () => {
  noa = await createUser({ firstName: "Noa", lastName: "Levi" });
  validator = await createValidator({ firstName: "Tamar", lastName: "Shapiro" });
});

const create = (user: User, startDate: unknown, endDate: unknown, reason?: unknown) =>
  call("POST", "/vacation-requests", { as: user, body: { startDate, endDate, reason } });
const edit = (user: User, id: string, changes: object) =>
  call("PATCH", `/vacation-requests/${id}`, { as: user, body: changes });
const cancel = (user: User, id: string) =>
  call("POST", `/vacation-requests/${id}/cancel`, { as: user, body: {} });

const expectError = (response: { status?: number; body: any }, status: number, code: string) => {
  expect(response.body.error?.code).toBe(code);
  expect(response.status).toBe(status);
};

describe("submitting a request", () => {
  it("creates a pending request and returns the dates untouched", async () => {
    const { status, body } = await create(noa, "2027-04-11", "2027-04-15", "  Family trip  ");
    expect(status).toBe(201);
    expect(body).toMatchObject({
      userId: noa.id,
      employeeName: "Noa Levi",
      startDate: "2027-04-11",
      endDate: "2027-04-15",
      workingDays: 5,
      reason: "Family trip",
      status: "PENDING",
      decidedBy: null,
    });
  });

  it.each([
    ["a missing end date", { startDate: "2027-04-11" }],
    ["a date that does not exist", { startDate: "2027-02-30", endDate: "2027-03-02" }],
    ["a timestamp", { startDate: "2027-04-11T00:00:00Z", endDate: "2027-04-12" }],
    ["a reason that is not text", { startDate: "2027-04-11", endDate: "2027-04-12", reason: 42 }],
  ])("refuses %s", async (_label, body) => {
    expectError(await call("POST", "/vacation-requests", { as: noa, body }), 400, "VALIDATION_ERROR");
  });

  it("ignores a status or an owner sent by the client", async () => {
    const other = await createUser();
    const { body } = await call("POST", "/vacation-requests", {
      as: noa,
      body: { startDate: "2027-04-11", endDate: "2027-04-12", status: "APPROVED", userId: other.id },
    });
    expect(body).toMatchObject({ status: "PENDING", userId: noa.id });
  });
});

describe("rule 1: the end date is on or after the start date", () => {
  it("refuses an end date before the start date", async () => {
    expectError(await create(noa, "2027-04-12", "2027-04-11"), 409, "END_BEFORE_START");
  });

  it("accepts a one-day vacation", async () => {
    const { status, body } = await create(noa, "2027-04-12", "2027-04-12");
    expect(status).toBe(201);
    expect(body.workingDays).toBe(1);
  });

  it("applies to an edit of a single date", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    expectError(await edit(noa, id, { startDate: "2027-04-13" }), 409, "END_BEFORE_START");
  });
});

describe("rule 2: no overlapping requests for the same user", () => {
  beforeEach(() => submit(noa, "2027-04-11", "2027-04-15"));

  it.each([
    ["the same dates", "2027-04-11", "2027-04-15"],
    ["dates inside", "2027-04-12", "2027-04-13"],
    ["dates around", "2027-04-08", "2027-04-20"],
    ["a shared first day", "2027-04-07", "2027-04-11"],
    ["a shared last day", "2027-04-15", "2027-04-18"],
  ])("refuses %s", async (_label, startDate, endDate) => {
    expectError(await create(noa, startDate, endDate), 409, "OVERLAPPING_REQUEST");
  });

  it("accepts the days right before and right after", async () => {
    expect((await create(noa, "2027-04-08", "2027-04-10")).status).toBe(201);
    expect((await create(noa, "2027-04-16", "2027-04-18")).status).toBe(201);
  });

  it("accepts the same dates for someone else", async () => {
    expect((await create(await createUser(), "2027-04-11", "2027-04-15")).status).toBe(201);
  });

  it("applies to an edit, but a request does not overlap itself", async () => {
    const { id } = await submit(noa, "2027-04-18", "2027-04-19");
    expectError(await edit(noa, id, { startDate: "2027-04-14" }), 409, "OVERLAPPING_REQUEST");
    expect((await edit(noa, id, { endDate: "2027-04-20" })).status).toBe(200);
  });

  it("accepts only one of two simultaneous requests", async () => {
    const responses = await Promise.all([
      create(noa, "2027-05-02", "2027-05-04"),
      create(noa, "2027-05-03", "2027-05-05"),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });
});

describe("rule 2: which statuses reserve their dates", () => {
  it("still refuses once the first request is approved", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    await approve(validator, id);
    expectError(await create(noa, "2027-04-11", "2027-04-12"), 409, "OVERLAPPING_REQUEST");
  });

  it("frees the dates of a rejected request", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    await reject(validator, id, "Release week");
    expect((await create(noa, "2027-04-11", "2027-04-12")).status).toBe(201);
  });

  it("frees the dates of a cancelled request", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    await cancel(noa, id);
    expect((await create(noa, "2027-04-11", "2027-04-12")).status).toBe(201);
  });
});

describe("rule 3: no vacation in the past", () => {
  it("refuses a start date before today", async () => {
    expectError(await create(noa, YESTERDAY, "2027-04-06"), 409, "START_IN_PAST");
  });

  it("accepts a vacation starting today", async () => {
    expect((await create(noa, TODAY, TODAY)).status).toBe(201);
  });

  it("applies to an edit", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    expectError(await edit(noa, id, { startDate: YESTERDAY }), 409, "START_IN_PAST");
  });

  it("applies to a late approval, but the request can still be rejected", async () => {
    const late = await submit(noa, "2027-04-11", "2027-04-13");
    const startsToday = await submit(await createUser(), "2027-04-12", "2027-04-13");
    vi.setSystemTime(new Date("2027-04-12T09:00:00Z"));

    expectError(await approve(validator, late.id), 409, "START_IN_PAST");
    expect((await approve(validator, startsToday.id)).status).toBe(200);
    expect((await reject(validator, late.id, "Please pick new dates")).status).toBe(200);
  });
});

describe("rule 4: only the owner edits or cancels, and only while pending", () => {
  it("lets the owner edit the dates and clear the reason", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12", "Trip");
    const { status, body } = await edit(noa, id, { endDate: "2027-04-13", reason: "" });
    expect(status).toBe(200);
    expect(body).toMatchObject({ startDate: "2027-04-11", endDate: "2027-04-13", reason: null });
  });

  it("keeps the reason when the edit does not mention it", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12", "Trip");
    expect((await edit(noa, id, { endDate: "2027-04-13" })).body.reason).toBe("Trip");
  });

  it("refuses to edit or cancel someone else's request, even for a validator", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    for (const intruder of [await createUser(), validator]) {
      expectError(await edit(intruder, id, { endDate: "2027-04-13" }), 404, "REQUEST_NOT_FOUND");
      expectError(await cancel(intruder, id), 404, "REQUEST_NOT_FOUND");
    }
  });

  it.each(["approved", "rejected", "cancelled"])(
    "refuses to edit or cancel an %s request",
    async (status) => {
      const { id } = await submit(noa, "2027-04-11", "2027-04-12");
      if (status === "approved") await approve(validator, id);
      if (status === "rejected") await reject(validator, id, "Release week");
      if (status === "cancelled") await cancel(noa, id);
      expectError(await edit(noa, id, { endDate: "2027-04-13" }), 409, "NOT_PENDING");
      expectError(await cancel(noa, id), 409, "NOT_PENDING");
    },
  );

  it("answers 404 for an unknown request and 400 for a malformed id", async () => {
    expectError(await cancel(noa, "7f3c1f7e-0d0a-4a53-9d5f-0c1f0a3b2c1d"), 404, "REQUEST_NOT_FOUND");
    expectError(await cancel(noa, "42"), 400, "VALIDATION_ERROR");
  });
});

describe("rule 5: a rejection needs a comment", () => {
  it.each([undefined, "", "   "])("refuses the comment %j", async (comment) => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    expectError(await reject(validator, id, comment), 409, "COMMENT_REQUIRED");
    const { body } = await call("GET", `/vacation-requests/${id}`, { as: noa });
    expect(body.status).toBe("PENDING");
  });

  it("stores the comment for the requester", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    const { status, body } = await reject(validator, id, "Release week");
    expect(status).toBe(200);
    expect(body).toMatchObject({
      status: "REJECTED",
      decisionComment: "Release week",
      decidedBy: "Tamar Shapiro",
    });
  });

  it("does not require one to approve", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    expect((await approve(validator, id)).body).toMatchObject({ status: "APPROVED", decisionComment: null });
  });
});

describe("rule 6: only validators decide, and never on their own request", () => {
  it("refuses a requester, including the owner", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    for (const requester of [noa, await createUser()]) {
      expectError(await approve(requester, id), 403, "VALIDATOR_ONLY");
      expectError(await reject(requester, id, "No"), 403, "VALIDATOR_ONLY");
    }
  });

  it("refuses a validator deciding on their own request, but another one can", async () => {
    const { id } = await submit(validator, "2027-04-11", "2027-04-12");
    expectError(await approve(validator, id), 409, "OWN_REQUEST");
    expectError(await reject(validator, id, "No"), 409, "OWN_REQUEST");
    expect((await approve(await createValidator(), id)).status).toBe(200);
  });

  it("accepts only one of two simultaneous decisions", async () => {
    const { id } = await submit(noa, "2027-04-11", "2027-04-12");
    const responses = await Promise.all([
      approve(validator, id),
      reject(await createValidator(), id, "Release week"),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  });
});

describe("a decision applies to what the validator saw", () => {
  it.each([
    ["approve", {}],
    ["reject", { comment: "Release week" }],
  ])("refuses to %s a request edited in the meantime", async (decision, extra) => {
    const seen = await submit(noa, "2027-04-11", "2027-04-12");
    await edit(noa, seen.id, { endDate: "2027-06-30" });
    const decide = (updatedAt?: string) =>
      call("POST", `/vacation-requests/${seen.id}/${decision}`, { as: validator, body: { updatedAt, ...extra } });

    expectError(await decide(seen.updatedAt), 409, "REQUEST_CHANGED");
    expectError(await decide(), 400, "VALIDATION_ERROR");
    const { body } = await call("GET", `/vacation-requests/${seen.id}`, { as: validator });
    expect(body.status).toBe("PENDING");
    expect((await decide(body.updatedAt)).status).toBe(200);
  });
});

describe("limits against flooding", () => {
  it("refuses a vacation that ends more than two years ahead", async () => {
    expect((await create(noa, "2029-04-02", "2029-04-02")).status).toBe(201);
    expectError(await create(noa, "2029-04-03", "2029-04-08"), 409, "TOO_FAR_AHEAD");
    expectError(await create(noa, "9998-01-01", "9998-01-02"), 409, "TOO_FAR_AHEAD");
  });

  it("refuses more than 30 new requests a day for one user, even cancelled ones", async () => {
    await dataSource.manager.insert(
      VacationRequest,
      Array.from({ length: 30 }, () => ({
        userId: noa.id,
        startDate: "2027-04-11",
        endDate: "2027-04-11",
        status: RequestStatus.Cancelled,
      })),
    );
    expectError(await create(noa, "2027-05-02", "2027-05-02"), 429, "TOO_MANY_REQUESTS");
    expect((await create(await createUser(), "2027-05-02", "2027-05-02")).status).toBe(201);
    await dataSource.query(`UPDATE vacation_requests SET "createdAt" = now() - interval '25 hours'`);
    expect((await create(noa, "2027-05-02", "2027-05-02")).status).toBe(201);
  });
});

describe("rule 7: a request contains at least one working day", () => {
  it("refuses a weekend", async () => {
    // Friday and Saturday
    expectError(await create(noa, "2027-04-09", "2027-04-10"), 409, "NO_WORKING_DAYS");
  });
});
