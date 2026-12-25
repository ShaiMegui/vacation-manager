import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { validateQuery } from "../lib/request";
import { requireSession, requireValidator } from "../lib/session";
import { getBalance } from "../services/balance";
import { getUser, listUsers as findUsers } from "../services/users";

export const parseMe = (event: CommonEvent) => ({ session: requireSession(event) });

export const getMe = ({ session }: ReturnType<typeof parseMe>) => getUser(session.userId);

const balanceQuery = z
  .object({
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
    editedRequestId: z.uuid().optional(),
  })
  .refine((query) => !query.startDate === !query.endDate, "Send startDate and endDate together");

export const parseBalance = (event: CommonEvent) => ({
  session: requireSession(event),
  ...validateQuery(event, balanceQuery),
});

export function getMyBalance({
  session,
  startDate,
  endDate,
  editedRequestId,
}: ReturnType<typeof parseBalance>) {
  const planned = startDate && endDate ? { startDate, endDate } : undefined;
  return getBalance(session.userId, planned, editedRequestId);
}

export const parseListUsers = (event: CommonEvent) => ({ session: requireValidator(event) });

export const listUsers = async () => ({ items: await findUsers() });
