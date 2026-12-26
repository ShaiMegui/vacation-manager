import { Response } from "commoneventframework";
import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { z } from "zod";
import { RequestStatus } from "../entities/VacationRequest";
import { validateBody, validateId, validateQuery } from "../lib/request";
import { requireSession, requireValidator } from "../lib/session";
import * as requests from "../services/vacationRequests";
import { Parsed } from "./types";

/** An empty text means no text. */
const optionalText = z
  .string()
  .trim()
  .max(1000)
  .nullable()
  .transform((text) => text || null)
  .optional();

const vacation = z.object({ startDate: z.iso.date(), endDate: z.iso.date(), reason: optionalText });
const status = z.enum(RequestStatus).optional();

// --- Requester -------------------------------------------------------------

export const parseCreate = async (event: CommonEvent) => ({
  session: await requireSession(event),
  vacation: validateBody(event, vacation),
});

export async function createRequest({ session, vacation }: Parsed<typeof parseCreate>) {
  return new Response(201, await requests.createRequest(session.userId, vacation));
}

export const parseListMine = async (event: CommonEvent) => ({
  session: await requireSession(event),
  ...validateQuery(event, z.object({ status })),
});

export const listMine = async ({ session, status }: Parsed<typeof parseListMine>) => ({
  items: await requests.listOwnRequests(session.userId, status),
});

export const parseRequestId = async (event: CommonEvent) => ({
  session: await requireSession(event),
  id: validateId(event),
});

export const getRequest = ({ session, id }: Parsed<typeof parseRequestId>) =>
  requests.getRequest(session, id);

export const getHistory = async ({ session, id }: Parsed<typeof parseRequestId>) => ({
  items: await requests.getRequestHistory(session, id),
});

export const cancelRequest = ({ session, id }: Parsed<typeof parseRequestId>) =>
  requests.cancelRequest(session.userId, id);

export const parseUpdate = async (event: CommonEvent) => ({
  session: await requireSession(event),
  id: validateId(event),
  changes: validateBody(event, vacation.partial()),
});

export const updateRequest = ({ session, id, changes }: Parsed<typeof parseUpdate>) =>
  requests.updateRequest(session.userId, id, changes);

// --- Validator -------------------------------------------------------------

const listQuery = z.object({
  status,
  userId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const parseListAll = async (event: CommonEvent) => ({
  session: await requireValidator(event),
  filters: validateQuery(event, listQuery),
});

export const listAll = ({ filters }: Parsed<typeof parseListAll>) => requests.listAllRequests(filters);

export const parseDecision = async (event: CommonEvent) => ({
  session: await requireValidator(event),
  id: validateId(event),
  // The comment is optional here even for a rejection: requiring it is a business rule, enforced by the service.
  ...validateBody(event, z.object({ comment: optionalText, updatedAt: z.iso.datetime() })),
});

export const approveRequest = ({ session, id, updatedAt, comment }: Parsed<typeof parseDecision>) =>
  requests.decideRequest(session.userId, id, RequestStatus.Approved, updatedAt, comment);

export const rejectRequest = ({ session, id, updatedAt, comment }: Parsed<typeof parseDecision>) =>
  requests.decideRequest(session.userId, id, RequestStatus.Rejected, updatedAt, comment);
