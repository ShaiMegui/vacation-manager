import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateQuery } from "../lib/request";
import { requireSession, requireValidator } from "../lib/session";
import * as calendar from "../services/calendar";
import { Parsed } from "./types";

const range = z.object({ from: z.iso.date(), to: z.iso.date() });

export const parseCalendar = async (event: CommonEvent) => ({
  session: await requireSession(event),
  ...validateQuery(event, range),
});

export const getCalendar = ({ session, from, to }: Parsed<typeof parseCalendar>) =>
  calendar.getCalendar(session, from, to);

export const parseCoverage = async (event: CommonEvent) => ({
  session: await requireValidator(event),
  ...validateQuery(event, range.extend({ excludeUserId: z.uuid().optional() })),
});

export const getCoverage = ({ from, to, excludeUserId }: Parsed<typeof parseCoverage>) =>
  calendar.getCoverage(from, to, excludeUserId);
