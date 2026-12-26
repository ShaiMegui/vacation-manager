/** "YYYY-MM-DD", without time or time zone. */
export type IsoDate = string;

export type Role = "REQUESTER" | "VALIDATOR";
export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

export interface VacationRequest {
  id: string;
  userId: string;
  employeeName: string;
  startDate: IsoDate;
  endDate: IsoDate;
  workingDays: number;
  reason: string | null;
  status: RequestStatus;
  decisionComment: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VacationInput {
  startDate: IsoDate;
  endDate: IsoDate;
  reason: string | null;
}

export interface Balance {
  year: number;
  annualAllowance: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface PlannedBalance extends Balance {
  requestedDays: number;
  exceedsAllowance: boolean;
}

/** A few days to request next to public holidays, and the whole time off they give. */
export interface BestDates {
  startDate: IsoDate;
  endDate: IsoDate;
  workingDays: number;
  offFrom: IsoDate;
  offTo: IsoDate;
  daysOff: number;
  holidays: string[];
}

export interface CalendarVacation {
  /** Null, like userId, for those who cannot open the request: only its owner and the validators can. */
  id: string | null;
  userId: string | null;
  employeeName: string;
  startDate: IsoDate;
  endDate: IsoDate;
  workingDays: number;
  status: "PENDING" | "APPROVED";
}

export interface TeamCalendar {
  today: IsoDate;
  /** JavaScript weekday numbers: 0 is Sunday. */
  weekendDays: number[];
  holidays: { date: IsoDate; label: string }[];
  vacations: CalendarVacation[];
}

/** Colleagues off, or asking to be, on the dates of a request. */
export interface Coverage {
  peopleAway: number;
  vacations: {
    id: string;
    employeeName: string;
    startDate: IsoDate;
    endDate: IsoDate;
    status: "PENDING" | "APPROVED";
    sharedWorkingDays: number;
  }[];
}

export interface HistoryEntry {
  id: string;
  /** Null for the first entry, when the request was made. */
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  actorName: string;
  comment: string | null;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: "REQUEST_APPROVED" | "REQUEST_REJECTED";
  readAt: string | null;
  createdAt: string;
  requestId: string;
  startDate: IsoDate;
  endDate: IsoDate;
  comment: string | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
