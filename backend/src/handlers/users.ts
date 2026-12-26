import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateQuery } from "../lib/request";
import { requireSession, requireValidator } from "../lib/session";
import { getBalance } from "../services/balance";
import { findBestDates } from "../services/bestDates";
import { getUser, listUsers as findUsers } from "../services/users";
import { Parsed } from "./types";

export const parseMe = async (event: CommonEvent) => ({ session: await requireSession(event) });

export const getMe = ({ session }: Parsed<typeof parseMe>) => getUser(session.userId);

const balanceQuery = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
    editedRequestId: z.uuid().optional(),
  })
  .refine((query) => !query.startDate === !query.endDate, "Send startDate and endDate together");

export const parseBalance = async (event: CommonEvent) => ({
  session: await requireSession(event),
  ...validateQuery(event, balanceQuery),
});

export function getMyBalance({
  session,
  year,
  startDate,
  endDate,
  editedRequestId,
}: Parsed<typeof parseBalance>) {
  const planned = startDate && endDate ? { startDate, endDate } : undefined;
  return getBalance(session.userId, { year, planned, editedRequestId });
}

export const getBestDates = async ({ session }: Parsed<typeof parseMe>) => ({
  items: await findBestDates(session.userId),
});

export const parseListUsers = async (event: CommonEvent) => ({ session: await requireValidator(event) });

export const listUsers = async () => ({ items: await findUsers() });
