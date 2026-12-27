import { EntityManager, In, LessThanOrEqual, MoreThanOrEqual, Not, Raw } from "typeorm";
import { dataSource } from "../db/dataSource";
import { Notification, NotificationType } from "../entities/Notification";
import { RequestStatusHistory } from "../entities/RequestStatusHistory";
import { fullName, Role, User } from "../entities/User";
import { RequestStatus, VacationRequest } from "../entities/VacationRequest";
import { addDays, assertRange, IsoDate, today } from "../lib/dates";
import { conflict, HttpError } from "../lib/errors";
import { Session } from "../lib/session";
import { countWorkingDays, loadHolidayDates } from "./workingDays";

/** Only these two statuses reserve their dates. */
export const ACTIVE_STATUSES = [RequestStatus.Pending, RequestStatus.Approved];

const MAX_DAYS_AHEAD = 2 * 365;
const MAX_NEW_REQUESTS_PER_DAY = 30;

interface VacationInput {
  startDate: IsoDate;
  endDate: IsoDate;
  reason?: string | null;
}

function toRequestDto(request: VacationRequest, holidays: ReadonlySet<IsoDate>) {
  const { id, userId, startDate, endDate, reason, status, decisionComment, decidedAt } = request;
  return {
    id,
    userId,
    employeeName: fullName(request.user),
    startDate,
    endDate,
    workingDays: countWorkingDays(startDate, endDate, holidays),
    reason,
    status,
    decisionComment,
    decidedBy: request.decidedBy && fullName(request.decidedBy),
    decidedAt,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Business rules
// ---------------------------------------------------------------------------

/** Rules 1, 2, 3 and 7. Call it inside a transaction that holds the lock on the user. */
async function assertVacationAllowed(
  manager: EntityManager,
  userId: string,
  { startDate, endDate }: VacationInput,
  editedRequestId?: string,
): Promise<void> {
  if (endDate < startDate) {
    throw conflict("END_BEFORE_START", "The end date cannot be before the start date.");
  }
  if (startDate < today()) {
    throw conflict("START_IN_PAST", "A vacation cannot start in the past.");
  }
  if (endDate > addDays(today(), MAX_DAYS_AHEAD)) {
    throw conflict("TOO_FAR_AHEAD", "A vacation cannot end more than two years from now.");
  }
  assertRange(startDate, endDate);
  if (countWorkingDays(startDate, endDate, await loadHolidayDates()) === 0) {
    throw conflict("NO_WORKING_DAYS", "These dates are already days off, there is nothing to request.");
  }
  const overlapping = await manager.findOneBy(VacationRequest, {
    userId,
    status: In(ACTIVE_STATUSES),
    startDate: LessThanOrEqual(endDate),
    endDate: MoreThanOrEqual(startDate),
    ...(editedRequestId && { id: Not(editedRequestId) }),
  });
  if (overlapping) {
    throw conflict("OVERLAPPING_REQUEST", "You already have a request that includes some of these dates.");
  }
}

/** Cancelling frees the dates, so without this one account could fill the table. */
async function assertDailyLimit(manager: EntityManager, userId: string): Promise<void> {
  const createdToday = await manager.countBy(VacationRequest, {
    userId,
    createdAt: Raw((column) => `${column} > now() - interval '1 day'`),
  });
  if (createdToday >= MAX_NEW_REQUESTS_PER_DAY) {
    throw new HttpError(429, "TOO_MANY_REQUESTS", "You made too many requests today. Try again tomorrow.");
  }
}

/** Rule 4, first half. Answers as if the request did not exist, so as not to confirm that it does. */
function assertOwner(request: Pick<VacationRequest, "userId">, userId: string): void {
  if (request.userId !== userId) throw requestNotFound();
}

/** Rule 4, second half. Also stops two validators from deciding the same request. */
function assertPending(request: VacationRequest): void {
  if (request.status !== RequestStatus.Pending) {
    throw conflict("NOT_PENDING", `This request is already ${request.status.toLowerCase()}.`);
  }
}

// ---------------------------------------------------------------------------
// Locks and transitions
// ---------------------------------------------------------------------------

/** One user's requests are written one at a time, so two simultaneous ones cannot overlap. */
async function lockUser(manager: EntityManager, userId: string): Promise<void> {
  await manager.findOne(User, { where: { id: userId }, lock: { mode: "pessimistic_write" } });
}

async function lockRequest(manager: EntityManager, id: string): Promise<VacationRequest> {
  const request = await manager.findOne(VacationRequest, {
    where: { id },
    lock: { mode: "pessimistic_write" },
  });
  if (!request) throw requestNotFound();
  return request;
}

const requestNotFound = (): HttpError =>
  new HttpError(404, "REQUEST_NOT_FOUND", "This request does not exist.");

/** Saves the request and its history entry together: the audit trail can never miss a change. */
async function changeStatus(
  manager: EntityManager,
  request: VacationRequest,
  toStatus: RequestStatus,
  actorId: string,
  comment: string | null = null,
): Promise<void> {
  const fromStatus = request.status;
  request.status = toStatus;
  await manager.save(request);
  await manager.insert(RequestStatusHistory, {
    requestId: request.id,
    fromStatus,
    toStatus,
    actorId,
    comment,
  });
}

// ---------------------------------------------------------------------------
// Requester
// ---------------------------------------------------------------------------

export async function createRequest(userId: string, input: VacationInput) {
  const id = await dataSource.transaction(async (manager) => {
    await lockUser(manager, userId);
    await assertDailyLimit(manager, userId);
    await assertVacationAllowed(manager, userId, input);
    const request = await manager.save(
      manager.create(VacationRequest, { ...input, userId, status: RequestStatus.Pending }),
    );
    await manager.insert(RequestStatusHistory, {
      requestId: request.id,
      fromStatus: null,
      toStatus: RequestStatus.Pending,
      actorId: userId,
    });
    return request.id;
  });
  return loadRequest(id);
}

export async function updateRequest(userId: string, id: string, changes: Partial<VacationInput>) {
  await dataSource.transaction(async (manager) => {
    await lockUser(manager, userId);
    const request = await lockRequest(manager, id);
    assertOwner(request, userId);
    assertPending(request);
    Object.assign(request, changes);
    await assertVacationAllowed(manager, userId, request, id);
    await manager.save(request);
  });
  return loadRequest(id);
}

export async function cancelRequest(userId: string, id: string) {
  await dataSource.transaction(async (manager) => {
    const request = await lockRequest(manager, id);
    assertOwner(request, userId);
    assertPending(request);
    await changeStatus(manager, request, RequestStatus.Cancelled, userId);
  });
  return loadRequest(id);
}

export async function listOwnRequests(userId: string, status?: RequestStatus) {
  const requests = await dataSource.manager.find(VacationRequest, {
    where: { userId, ...(status && { status }) },
    relations: { user: true, decidedBy: true },
    order: { startDate: "DESC" },
  });
  const holidays = await loadHolidayDates();
  return requests.map((request) => toRequestDto(request, holidays));
}

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

/**
 * Rules 3, 5 and 6. The role itself is checked in the input parser. `seenAt` is the updatedAt of the
 * version the validator read: the owner can still edit a pending request in the meantime.
 */
export async function decideRequest(
  validatorId: string,
  id: string,
  decision: RequestStatus.Approved | RequestStatus.Rejected,
  seenAt: string,
  comment: string | null = null,
) {
  if (decision === RequestStatus.Rejected && !comment) {
    throw conflict("COMMENT_REQUIRED", "Explain why you are rejecting this request.");
  }
  await dataSource.transaction(async (manager) => {
    const request = await lockRequest(manager, id);
    if (request.userId === validatorId) {
      throw conflict("OWN_REQUEST", "You cannot decide on your own request.");
    }
    assertPending(request);
    if (request.updatedAt.getTime() !== Date.parse(seenAt)) {
      throw conflict("REQUEST_CHANGED", "This request was edited in the meantime. Check it again first.");
    }
    // Rule 3 again: the request may have waited past its first day. Rejecting it stays possible.
    if (decision === RequestStatus.Approved && request.startDate < today()) {
      throw conflict("START_IN_PAST", "This vacation has already started. Reject it, or ask for new dates.");
    }
    request.decisionComment = comment;
    request.decidedById = validatorId;
    request.decidedAt = new Date();
    await changeStatus(manager, request, decision, validatorId, comment);
    await manager.insert(Notification, {
      userId: request.userId,
      requestId: id,
      type:
        decision === RequestStatus.Approved
          ? NotificationType.RequestApproved
          : NotificationType.RequestRejected,
    });
  });
  return loadRequest(id);
}

interface ListFilters {
  status?: RequestStatus;
  userId?: string;
  page: number;
  pageSize: number;
}

export async function listAllRequests({ status, userId, page, pageSize }: ListFilters) {
  const [requests, total] = await dataSource.manager.findAndCount(VacationRequest, {
    where: { ...(status && { status }), ...(userId && { userId }) },
    relations: { user: true, decidedBy: true },
    // The id settles ties, otherwise a row could show up on two pages.
    order: { status: "ASC", startDate: "DESC", id: "ASC" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  const holidays = await loadHolidayDates();
  return { items: requests.map((request) => toRequestDto(request, holidays)), total, page, pageSize };
}

// ---------------------------------------------------------------------------
// Both roles
// ---------------------------------------------------------------------------

async function loadRequest(id: string) {
  const request = await dataSource.manager.findOne(VacationRequest, {
    where: { id },
    relations: { user: true, decidedBy: true },
  });
  if (!request) throw requestNotFound();
  return toRequestDto(request, await loadHolidayDates());
}

/** The reason and the decision comment are private: only the owner and the validators see them. */
export async function getRequest(viewer: Session, id: string) {
  const request = await loadRequest(id);
  if (viewer.role !== Role.Validator) assertOwner(request, viewer.userId);
  return request;
}

export async function getRequestHistory(viewer: Session, id: string) {
  await getRequest(viewer, id);
  const entries = await dataSource.manager.find(RequestStatusHistory, {
    where: { requestId: id },
    relations: { actor: true },
    order: { createdAt: "ASC" },
  });
  return entries.map(({ id: entryId, fromStatus, toStatus, actor, comment, createdAt }) => ({
    id: entryId,
    fromStatus,
    toStatus,
    actorName: fullName(actor),
    comment,
    createdAt,
  }));
}
