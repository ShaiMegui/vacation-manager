import { describe, expect, it } from "vitest";
import type { CalendarVacation, IsoDate } from "@/api/types";
import { placeBars, weeksOf } from "./calendarGrid";

const vacation = (id: string, startDate: IsoDate, endDate: IsoDate) =>
  ({ id, startDate, endDate, employeeName: id, userId: id, workingDays: 1, status: "APPROVED" }) as CalendarVacation;

describe("weeksOf", () => {
  it("covers the month with full weeks, across New Year", () => {
    const weeks = weeksOf("2027-01");
    expect(weeks).toHaveLength(6);
    expect(weeks[0]![0]).toBe("2026-12-27");
    expect(weeks[5]![6]).toBe("2027-02-06");
  });

  it("adds no empty week when the month fits exactly", () => {
    // February 2026 runs from Sunday the 1st to Saturday the 28th
    expect(weeksOf("2026-02")).toHaveLength(4);
  });
});

describe("placeBars", () => {
  const week = weeksOf("2027-01")[1]!; // 3 to 9 January

  it("cuts a vacation at the edges of the week", () => {
    expect(placeBars(week, [vacation("long", "2026-12-30", "2027-01-20")])).toMatchObject([
      { column: 1, span: 7, lane: 1, startsEarlier: true, endsLater: true },
    ]);
  });

  it("stacks overlapping vacations and reuses a lane once it is free", () => {
    const bars = placeBars(week, [
      vacation("a", "2027-01-03", "2027-01-04"),
      vacation("b", "2027-01-04", "2027-01-06"),
      vacation("c", "2027-01-05", "2027-01-05"),
      vacation("elsewhere", "2027-01-10", "2027-01-12"),
    ]);
    expect(bars.map(({ vacation: { id }, column, span, lane }) => [id, column, span, lane])).toEqual([
      ["a", 1, 2, 1],
      ["b", 2, 3, 2],
      ["c", 3, 1, 1],
    ]);
  });
});
