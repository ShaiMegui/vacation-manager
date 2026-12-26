import type { IsoDate, VacationRequest } from "@/api/types";
import { daysBetween } from "./dates";

/** The headline of the dashboard, and the vacation it talks about. */
export function describeNextVacation(
  requests: VacationRequest[],
  today: IsoDate,
): { title: string; request?: VacationRequest } {
  const request = requests
    .filter(
      ({ status, startDate, endDate }) =>
        (status === "APPROVED" && endDate >= today) || (status === "PENDING" && startDate > today),
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  if (!request) return { title: "Nothing planned yet" };

  const days = daysBetween(today, request.startDate);
  if (days <= 0) return { title: "You are on vacation, enjoy it", request };
  if (days === 1) return { title: "Your next vacation starts tomorrow", request };
  return { title: `${days} days until your next vacation`, request };
}
