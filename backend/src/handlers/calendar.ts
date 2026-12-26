import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateQuery } from "../lib/request";
import { requireSession, requireValidator } from "../lib/session";
import * as calendar from "../services/calendar";

const range = z.object({ from: z.iso.date(), to: z.iso.date() });

export const parseCalendar = (event: CommonEvent) => ({
  session: requireSession(event),
  ...validateQuery(event, range),
});

export const getCalendar = ({ from, to }: ReturnType<typeof parseCalendar>) => calendar.getCalendar(from, to);

export const parseCoverage = (event: CommonEvent) => ({
  session: requireValidator(event),
  ...validateQuery(event, range.extend({ excludeUserId: z.uuid().optional() })),
});

export const getCoverage = ({ from, to, excludeUserId }: ReturnType<typeof parseCoverage>) =>
  calendar.getCoverage(from, to, excludeUserId);
