import { Ban, CircleCheck, CircleX, Clock } from "@lucide/vue";
import type { Component } from "vue";
import type { RequestStatus } from "@/api/types";

interface StatusStyle {
  label: string;
  /** Statuses never rely on colour alone. */
  icon: Component;
  classes: string;
}

/** The one place that says how a status looks. The client's three statuses come first. */
export const STATUSES: Record<RequestStatus, StatusStyle> = {
  PENDING: { label: "Pending", icon: Clock, classes: "bg-pending-soft text-pending" },
  APPROVED: { label: "Approved", icon: CircleCheck, classes: "bg-approved-soft text-approved" },
  REJECTED: { label: "Rejected", icon: CircleX, classes: "bg-rejected-soft text-rejected" },
  CANCELLED: { label: "Cancelled", icon: Ban, classes: "bg-cancelled-soft text-cancelled" },
};

/** A vacation on the calendar. Pending ones are dashed: they may still change. */
export const CALENDAR_CLASSES = {
  PENDING: "border-dashed border-pending/50 bg-pending-soft text-pending",
  APPROVED: "border-transparent bg-approved-soft text-approved",
};

export const STATUS_KEYS = Object.keys(STATUSES) as RequestStatus[];
