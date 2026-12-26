import { describe, expect, it } from "vitest";
import type { RequestStatus, VacationRequest } from "@/api/types";
import { describeNextVacation } from "./nextVacation";

const request = (startDate: string, endDate: string, status: RequestStatus = "APPROVED") =>
  ({ id: startDate, startDate, endDate, status }) as VacationRequest;
const titleOn = (today: string, ...requests: VacationRequest[]) => describeNextVacation(requests, today).title;

describe("describeNextVacation", () => {
  it("counts the days until the closest vacation, whatever the order of the list", () => {
    const requests = [request("2027-02-01", "2027-02-03"), request("2027-01-05", "2027-01-09", "PENDING")];
    const { title, request: next } = describeNextVacation(requests, "2026-12-26");
    expect(title).toBe("10 days until your next vacation");
    expect(next?.startDate).toBe("2027-01-05");
  });

  it("speaks normally the day before", () => {
    expect(titleOn("2027-01-04", request("2027-01-05", "2027-01-09"))).toBe("Your next vacation starts tomorrow");
  });

  it("knows when the vacation is on, last day included", () => {
    expect(titleOn("2027-01-05", request("2027-01-05", "2027-01-09"))).toBe("You are on vacation, enjoy it");
    expect(titleOn("2027-01-09", request("2027-01-05", "2027-01-09"))).toBe("You are on vacation, enjoy it");
  });

  it("ignores what is over, refused, cancelled, or started without an answer", () => {
    const requests = [
      request("2026-12-01", "2026-12-05"),
      request("2027-01-05", "2027-01-06", "REJECTED"),
      request("2027-01-07", "2027-01-08", "CANCELLED"),
      request("2026-12-25", "2026-12-28", "PENDING"),
    ];
    expect(describeNextVacation(requests, "2026-12-26")).toEqual({ title: "Nothing planned yet" });
  });
});
